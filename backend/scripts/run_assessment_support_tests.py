"""Fixed isolated destination, additive migration, focused tests; no operational DB writes."""

import asyncio
import os
import subprocess
import sys

from sqlalchemy import text
from sqlalchemy.ext.asyncio import create_async_engine

from app.core.config import get_settings
from scripts.run_eipd_tests import TEST_DATABASE, build_environment, verify_destination


async def prepare(env):
    engine = create_async_engine(env["DATABASE_URL"], echo=False, hide_parameters=True)
    runtime = create_async_engine(
        env["APP_DATABASE_URL"], echo=False, hide_parameters=True
    )
    try:
        async with engine.connect() as db:
            await db.execute(text("SET TRANSACTION READ ONLY"))
            if await db.scalar(
                text("SELECT current_database()")
            ) != TEST_DATABASE or await db.scalar(
                text("SELECT version_num FROM alembic_version")
            ) not in (
                "d16a3b7c8e52",
                "e67a4b829c10",
                "f6a24c8e9102",
                "a84f6e2c9103",
                "b95e7f3d1204",
                "c53e19d8a621",
                "a52c910be604",
                "bf5d10a26c41",
                "d51ba5e1a702",
                "e7638d2c904a",
                "f81c5a3d9e47",
                "a7c3e91f5b20",
                "b3d5f7a91c46",
                "d1a4f7c3b825",
                "e5b8a2d4c917",
                "b7c3d91e5a46",
                "c4e9a1b7d052",
                "d8f2a6c1b497",
                "e5a3c7f1d284",
                "f7b4d2a9c615",
                "a1c8e5d3f729",
                "b2d9f4a6c831",
                "c7e1a4d9b352",
                "d4a8f1c6b973",
                "e9c2b7a4d158",
                "f3d5a8c1b762",
                "a8e3d6b1c409",
                "b4f7c2e9a105",
                "c5a9e2d7b814",
                "d6b3f8a1c902",
                "e7c4a9d2b160",
                "f8d2b5a7c031",
                "c9e3a6f1d482",
                "a7c3e91d5b60",
            ):
                raise ValueError("Destino aislado no admitido")
            for table in (
                "eipd_policy_publications",
                "eipd_policy_selections",
                "eipd_policy_selector",
            ):
                if await db.scalar(text("SELECT count(*) FROM " + table)):
                    raise ValueError("Estado aislado no vacio")
        async with runtime.connect() as db:
            row = (
                await db.execute(
                    text(
                        "SELECT current_database(),current_user,rolbypassrls,rolsuper FROM pg_roles WHERE rolname=current_user"
                    )
                )
            ).one()
            if tuple(row) != (TEST_DATABASE, "app_user", False, False):
                raise ValueError("Runtime no admitido")
    finally:
        await engine.dispose()
        await runtime.dispose()
    subprocess.run(
        [sys.executable, "-m", "alembic", "upgrade", "head"], env=env, check=True
    )
    await verify_destination(env)


def main():
    if len(sys.argv) != 1:
        return 2
    env = build_environment(get_settings(), os.environ)
    asyncio.run(prepare(env))
    return subprocess.run(
        [
            sys.executable,
            "-m",
            "pytest",
            "-q",
            "--tb=short",
            "tests/test_assessment_support.py",
            "tests/test_assessment_support_api.py",
            "tests/test_eipd_test_runner.py",
        ],
        env=env,
    ).returncode


if __name__ == "__main__":
    raise SystemExit(main())
