import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

// Backup copies of the n8n workflows, exported from the running n8n (Milestone 15).
const WORKFLOWS_DIR = join(__dirname, '..', '..', '..', 'automations', 'workflows');
const CATCH_ALL_FILE = '00-error-catch-all.json';

const EXPECTED_FILES = [
  CATCH_ALL_FILE,
  '01-new-client-email.json',
  '02-weekly-status.json',
  '03-weekly-fix-reminder.json',
  '04-new-user-alert.json',
  '05-hot-lead-check.json',
];

// Values that must never reach Git: API keys, the real Gmail address and the tunnel address.
const FORBIDDEN_PATTERNS: Array<[string, RegExp]> = [
  ['OpenAI key', /sk-[A-Za-z0-9_-]{10,}/],
  ['Tavily key', /tvly-[A-Za-z0-9]{10,}/],
  ['Gmail address', /[A-Za-z0-9._%+-]+@gmail\.com/i],
  ['ngrok address', /ngrok-free\.(app|dev)/i],
  ['password value', /"password"\s*:\s*"[^"]+"/i],
];

interface WorkflowFile {
  id: string;
  name: string;
  nodes: unknown[];
  settings?: { errorWorkflow?: string };
}

const readText = (file: string) => readFileSync(join(WORKFLOWS_DIR, file), 'utf8');
const readWorkflow = (file: string) => JSON.parse(readText(file)) as WorkflowFile;

describe('n8n workflow backup files', () => {
  it('contains exactly the six expected workflows', () => {
    const files = readdirSync(WORKFLOWS_DIR).filter((file) => file.endsWith('.json'));
    expect(files.sort()).toEqual([...EXPECTED_FILES].sort());
  });

  it.each(EXPECTED_FILES)('%s is valid JSON with nodes', (file) => {
    const workflow = readWorkflow(file);
    expect(typeof workflow.name).toBe('string');
    expect(workflow.nodes.length).toBeGreaterThan(0);
  });

  it.each(EXPECTED_FILES.filter((file) => file !== CATCH_ALL_FILE))(
    '%s uses the Catch-All workflow as its Error Workflow',
    (file) => {
      const catchAllId = readWorkflow(CATCH_ALL_FILE).id;
      expect(readWorkflow(file).settings?.errorWorkflow).toBe(catchAllId);
    },
  );

  it.each(EXPECTED_FILES)('%s has no secrets or private addresses', (file) => {
    const text = readText(file);
    for (const [label, pattern] of FORBIDDEN_PATTERNS) {
      expect({ label, found: pattern.test(text) }).toEqual({ label, found: false });
    }
  });
});
