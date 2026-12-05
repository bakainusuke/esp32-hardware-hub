import { validateAllProjects } from '../src/lib/validateProjectsCore';

async function main() {
  const results = await validateAllProjects(process.cwd());

  if (results.length === 0) {
    console.error('[FAIL] No projects found under content/projects/');
    process.exit(1);
  }

  let hasFailures = false;
  for (const res of results) {
    if (res.ok) {
      console.log(`[PASS] ${res.slug}`);
      for (const warn of res.warnings) {
        console.log(`  [WARN] ${warn}`);
      }
    } else {
      hasFailures = true;
      console.error(`[FAIL] ${res.slug}`);
      for (const err of res.errors) {
        console.error(`  - ${err}`);
      }
    }
  }

  if (hasFailures) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
