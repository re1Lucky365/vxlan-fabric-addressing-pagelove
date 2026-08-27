<script>
  import { loadNetwork, addAllocation, deleteAllocation, setSetting, subscribe, rememberNetwork } from './api.js';
  import AllocationTable from './AllocationTable.svelte';
  import AllocationForm from './AllocationForm.svelte';
  import Share from './Share.svelte';
  import Reference from './Reference.svelte';
  import Section from './Section.svelte';

  let { id, dataPath, initialName = null } = $props();

  let network = $state(null);
  let allocations = $state([]);
  let error = $state(null);   // { status, message }
  let loading = $state(true);
  let tab = $state('register');
  let live = $state(false);

  // settings form
  let editName = $state('');
  let editDc = $state('');
  let settingsMsg = $state('');

  const tabs = [
    { id: 'register', label: 'Allocations' },
    { id: 'add', label: 'Add allocation' },
    { id: 'share', label: 'Share' },
    { id: 'settings', label: 'Settings' },
    { id: 'reference', label: 'Reference' },
  ];

  async function refresh() {
    if (!dataPath) { error = { status: 404, message: 'No such network.' }; loading = false; return; }
    try {
      const d = await loadNetwork(dataPath);
      network = d.network; allocations = d.allocations;
      editName = network.name; editDc = network.dcId;
      rememberNetwork(network.id, network.name);
      error = null;
    } catch (e) {
      error = { status: e.status, message: e.message };
    } finally {
      loading = false;
    }
  }

  $effect(() => {
    refresh();
    if (!dataPath) return;
    let timer;
    const stop = subscribe(dataPath, () => { live = true; clearTimeout(timer); timer = setTimeout(refresh, 150); });
    return () => { stop(); clearTimeout(timer); };
  });

  const onAdd = async (a) => { await addAllocation(dataPath, network.id, a); await refresh(); tab = 'register'; };
  const onDelete = async (aid) => { await deleteAllocation(dataPath, aid); await refresh(); };

  async function saveSettings(ev) {
    ev.preventDefault();
    settingsMsg = '';
    try {
      if (editName.trim() && editName.trim() !== network.name) await setSetting(dataPath, 'name', editName.trim());
      if (/^\d{1,3}$/.test(editDc) && editDc !== network.dcId) await setSetting(dataPath, 'dcId', editDc);
      await refresh();
      settingsMsg = 'Saved.';
    } catch (e) { settingsMsg = '✖ ' + e.message; }
  }
</script>

{#if loading}
  <p class="hint">Loading network…</p>
{:else if error}
  <Section title={initialName ?? 'Network'}>
    {#if error.status === 404}
      <p class="hint">There's no network at this address. Check the link you were given, or <a href="/">create a new one</a>.</p>
    {:else}
      <p class="hint error">✖ {error.message}</p>
    {/if}
  </Section>
{:else}
  <div class="net-head">
    <div>
      <h2>{network.name}</h2>
      <p class="dim">DC_ID {network.dcId} · prefix <span class="mono">10.{network.dcId}.0.0/16</span> · {allocations.length} allocation{allocations.length === 1 ? '' : 's'}{#if live} · <span class="live">● live</span>{/if}</p>
    </div>
    <a class="dim" href="/">← Calculator</a>
  </div>

  <div class="tab-bar">
    {#each tabs as t}
      <button class="tab-btn {tab === t.id ? 'active' : ''}" onclick={() => (tab = t.id)}>{t.label}</button>
    {/each}
  </div>

  {#if tab === 'register'}
    <AllocationTable {allocations} dcId={network.dcId} {onDelete} />
  {:else if tab === 'add'}
    <AllocationForm {allocations} dcId={network.dcId} {onAdd} />
  {:else if tab === 'share'}
    <Share {dataPath} />
  {:else if tab === 'settings'}
    <form class="settings-form" onsubmit={saveSettings}>
      <label class="field"><span>Network name</span><input bind:value={editName} maxlength="80" required></label>
      <label class="field"><span>DC_ID (second octet)</span><input bind:value={editDc} maxlength="3" pattern={"[0-9]{1,3}"} inputmode="numeric" required></label>
      <button class="btn" type="submit">Save</button>
      {#if settingsMsg}<p class="hint">{settingsMsg}</p>{/if}
    </form>
    <p class="hint" style="margin-top:20px">Network id <span class="mono">{network.id}</span> · created {network.created ? new Date(network.created).toLocaleString() : '—'}</p>
  {:else}
    <Reference />
  {/if}
{/if}
