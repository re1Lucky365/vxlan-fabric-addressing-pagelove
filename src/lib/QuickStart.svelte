<script>
  import { C } from './colors.js';
  import { createNetwork, recentNetworks, forgetNetwork } from './api.js';

  let name = $state('');
  let dcId = $state('1');
  let busy = $state(false);
  let error = $state('');
  let recent = $state(recentNetworks());

  async function create(ev) {
    ev.preventDefault();
    if (busy) return;
    busy = true; error = '';
    try {
      const id = await createNetwork({ name: name.trim() || 'Untitled network', dcId: dcId.trim() || '1' });
      location.href = `/n/${id}/`;
    } catch (e) {
      error = e.message; busy = false;
    }
  }

  function forget(id) { forgetNetwork(id); recent = recentNetworks(); }
</script>

<section class="quickstart">
  <div class="qs-intro">
    <h2>Quick start</h2>
    <p>
      This is a calculator and a shared register for a <strong>VXLAN fabric addressing schema</strong>.
      Pick one number — a <span style="color:{C.subnet};font-weight:700">SUBNET</span> (26–255) — plus a mask, and every
      other allocation (IP prefix, workload VLANs, VNIs, multicast group, firewall subnets) is derived deterministically.
      No spreadsheets, no guesswork, and nothing to look up on a switch that you can't read straight off the VLAN number.
    </p>
  </div>

  <ol class="qs-steps">
    <li>
      <strong>Try it</strong>
      <span>Use the <em>Calculator</em> tab below: move the sliders and watch every derived value update. <em>The Concept</em> and <em>Reference</em> explain the rules.</span>
    </li>
    <li>
      <strong>Create a network</strong>
      <span>Give your fabric a name and its <span class="mono">DC_ID</span> (the second octet of <span class="mono">10.&lt;DC_ID&gt;.0.0/16</span>). You get a private page at an unguessable address.</span>
      <form class="create-form" onsubmit={create}>
        <label class="field"><span>Network name</span><input bind:value={name} maxlength="80" placeholder="e.g. Sydney fabric" required></label>
        <label class="field"><span>DC_ID</span><input bind:value={dcId} maxlength="3" pattern={"[0-9]{1,3}"} inputmode="numeric" required title="Second octet: 10.<DC_ID>.x.x"></label>
        <button class="btn" type="submit" disabled={busy}>{busy ? 'Creating…' : 'Create network'}</button>
      </form>
      {#if error}<p class="hint error">✖ {error}</p>{/if}
    </li>
    <li>
      <strong>Share the link with your team</strong>
      <span>The link <em>is</em> the key — there are no accounts. Everyone who has it can add and remove allocations, and sees each other's changes live. Keep it like any shared-document link, and bookmark it.</span>
    </li>
    <li>
      <strong>Allocate together</strong>
      <span>Each allocation reserves a SUBNET for a workload. The register suggests the next free SUBNET, warns about overlaps, and the server rejects duplicates and misaligned prefixes — so the design stays consistent no matter who edits it.</span>
    </li>
    <li>
      <strong>Feed your automation</strong>
      <span>Every network is also a machine-readable document: fetch it as JSON-LD or subscribe to its change stream and drive your switch templates from the same source of truth.</span>
    </li>
  </ol>

  {#if recent.length}
    <div class="recent">
      <h3 class="section-title">Networks you've opened on this device</h3>
      <ul class="net-list">
        {#each recent as n (n.id)}
          <li>
            <a href="/n/{n.id}/">{n.name || n.id}</a>
            <span class="dim">{new Date(n.at).toLocaleDateString()}</span>
            <button class="icon-btn" title="Forget" onclick={() => forget(n.id)}>✕</button>
          </li>
        {/each}
      </ul>
    </div>
  {/if}
</section>
