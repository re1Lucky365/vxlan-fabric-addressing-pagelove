<script>
  import Concept from './lib/Concept.svelte';
  import Calculator from './lib/Calculator.svelte';
  import Scenarios from './lib/Scenarios.svelte';
  import Reference from './lib/Reference.svelte';
  import Network from './lib/Network.svelte';
  import QuickStart from './lib/QuickStart.svelte';
  import { routeInfo } from './lib/api.js';

  const route = routeInfo();

  const tabs = [
    { id: 'concept', label: 'The Concept', comp: Concept },
    { id: 'calculator', label: 'Calculator', comp: Calculator },
    { id: 'scenarios', label: 'Scenarios', comp: Scenarios },
    { id: 'reference', label: 'Reference', comp: Reference },
  ];

  let active = $state('concept');
  let Active = $derived(tabs.find((t) => t.id === active).comp);
</script>

<div class="container">
  <div class="header">
    <h1><a href="/">VXLAN Fabric Addressing Schema</a></h1>
    <p>One number in. Everything out.</p>
  </div>

  {#if route}
    <Network id={route.id} dataPath={route.dataPath} initialName={route.name} />
  {:else}
    <QuickStart />

    <div class="tab-bar">
      {#each tabs as t}
        <button class="tab-btn {active === t.id ? 'active' : ''}" onclick={() => (active = t.id)}>{t.label}</button>
      {/each}
    </div>

    <Active />
  {/if}
</div>
