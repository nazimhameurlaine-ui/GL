import os
import subprocess
import sys
from pathlib import Path


def test_app_refuses_development_secret_outside_development() -> None:
    backend_dir = Path(__file__).resolve().parents[1]
    env = os.environ.copy()
    env["APP_ENV"] = "production"
    env["SECRET_KEY"] = "development-only-change-me-use-a-long-random-key"
    env.pop("WEBHOOK_SECRET", None)

    result = subprocess.run(
        [sys.executable, "-c", "import app.main"],
        cwd=backend_dir,
        env=env,
        capture_output=True,
        text=True,
        check=False,
    )

    assert result.returncode != 0
    assert "A strong SECRET_KEY" in result.stderr
