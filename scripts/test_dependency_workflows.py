"""GitHub artifacts are shared by all jobs in a workflow run."""

import re
import unittest
from pathlib import Path


WORKFLOWS = Path(__file__).resolve().parents[1] / ".github" / "workflows"
PUBLISHER = re.compile(
    r"^\s*uses:\s*rvben/upd/\.github/workflows/dependency-(?:health|remediation)\.yml@",
    re.MULTILINE,
)


class DependencyWorkflowTests(unittest.TestCase):
    def test_each_publisher_has_its_own_run(self):
        for workflow in WORKFLOWS.glob("*.y*ml"):
            source = workflow.read_text()
            publishers = PUBLISHER.findall(source)
            if publishers:
                with self.subTest(workflow=workflow.name):
                    self.assertEqual(len(publishers), 1, "publishers share artifact names")
                    self.assertNotRegex(
                        source, r"(?m)^\s*matrix\s*:",
                        "matrix jobs share the same report and proposal artifacts",
                    )
