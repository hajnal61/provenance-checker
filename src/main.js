// Real C2PA verification using Adobe/CAI's official browser SDK.
// Docs: https://contentauth.github.io/c2pa-js/modules/_contentauth_c2pa-web.html
//
// We use the "/inline" build so the WASM binary is bundled directly into the
// JS bundle instead of needing a separately-hosted .wasm file. That's the
// simplest way to get this running locally; swap to the non-inline import
// (with wasmSrc pointed at a hosted .wasm) once you care about bundle size.
import { createC2pa } from '@contentauth/c2pa-web/inline';

const dropEl = document.getElementById('drop');
const fileInputEl = document.getElementById('fileInput');
const resultEl = document.getElementById('result');
const statusEl = document.getElementById('status');

let c2pa;

async function init() {
  statusEl.textContent = 'Loading verifier…';
  c2pa = await createC2pa();
  statusEl.textContent = 'Ready. Drop a file to check it.';
}
init().catch(err => {
  console.error(err);
  statusEl.textContent = 'Failed to load the verifier — see console for details.';
});

dropEl.addEventListener('click', () => fileInputEl.click());
dropEl.addEventListener('dragover', e => { e.preventDefault(); dropEl.classList.add('drag'); });
dropEl.addEventListener('dragleave', () => dropEl.classList.remove('drag'));
dropEl.addEventListener('drop', e => {
  e.preventDefault();
  dropEl.classList.remove('drag');
  const file = e.dataTransfer.files?.[0];
  if (file) checkFile(file);
});
fileInputEl.addEventListener('change', e => {
  const file = e.target.files?.[0];
  if (file) checkFile(file);
});

async function checkFile(file) {
  resultEl.innerHTML = '';
  statusEl.textContent = `Reading ${file.name}…`;

  try {
    const reader = await c2pa.reader.fromBlob(file.type, file);
    const manifestStore = await reader.manifestStore();

    // manifestStore is undefined/null when the file has no embedded
    // credential at all. That's the most common case in the wild —
    // most content in circulation was never signed.
    if (!manifestStore) {
      renderNoCredential(file);
      statusEl.textContent = 'Done.';
      return;
    }

    renderManifest(manifestStore, file);
    statusEl.textContent = 'Done.';
  } catch (err) {
    console.error(err);
    // A thrown error here usually still means "no valid manifest found",
    // but log the real error so you can tell that apart from a genuine bug
    // while you're building this out.
    renderNoCredential(file);
    statusEl.textContent = 'Done (no valid credential found).';
  }
}

function renderNoCredential(file) {
  resultEl.innerHTML = `
    <div class="card unverified">
      <h2>No credential found</h2>
      <p class="filename">${escapeHtml(file.name)}</p>
      <p class="caveat">
        This doesn't mean the file is fake — it likely just isn't signed,
        or the credential was stripped when it was uploaded/shared somewhere
        along the way. Absence of a credential isn't evidence either way.
      </p>
    </div>
  `;
}

function renderManifest(manifestStore, file) {
  // The exact shape of manifestStore depends on the installed SDK version —
  // log it once so you can see the real fields and adjust the picks below
  // to match what you actually get back.
  console.log('manifestStore:', manifestStore);

  const active = manifestStore.activeManifest ?? manifestStore.active_manifest ?? null;
  const validation = manifestStore.validationStatus ?? manifestStore.validation_status ?? [];
  const isValid = Array.isArray(validation) ? validation.length === 0 : true;

  const claimGenerator = active?.claimGenerator ?? active?.claim_generator ?? 'Unknown tool';
  const title = active?.title ?? file.name;
  const assertions = active?.assertions ?? [];

  const actionsAssertion = assertions.find(a => (a.label || '').includes('actions'));
  const actions = actionsAssertion?.data?.actions ?? [];

  const rows = [
    { label: 'Signed by', value: escapeHtml(String(claimGenerator)) },
    { label: 'Title', value: escapeHtml(String(title)) },
    { label: 'Signature status', value: isValid ? 'Valid' : 'Invalid / tampered' },
    { label: 'Recorded actions', value: actions.length ? actions.map(a => a.action).join(', ') : 'None recorded' },
  ];

  resultEl.innerHTML = `
    <div class="card ${isValid ? 'verified' : 'unverified'}">
      <h2>${isValid ? 'Signed credential found' : 'Credential found but invalid'}</h2>
      <p class="filename">${escapeHtml(file.name)}</p>
      <div class="rows">
        ${rows.map(r => `
          <div class="row">
            <div class="label">${r.label}</div>
            <div class="value">${r.value}</div>
          </div>
        `).join('')}
      </div>
      <p class="caveat">
        A valid signature confirms this file's history since it was signed —
        it does not independently confirm every claim inside the manifest is
        true. Treat this as a chain-of-custody record, not a truth detector.
      </p>
      <details>
        <summary>Raw manifest data</summary>
        <pre>${escapeHtml(JSON.stringify(manifestStore, null, 2))}</pre>
      </details>
    </div>
  `;
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}
