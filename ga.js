// A small genetic algorithm for the job shop scheduling problem.
// Test case: FT06 (Fisher and Thompson, 1963). Best possible makespan: 55.

// One row per job. Each pair is [machine, processing time], in the order the job must follow.
const JOBS = [
  [[2, 1], [0, 3], [1, 6], [3, 7], [5, 3], [4, 6]],
  [[1, 8], [2, 5], [4, 10], [5, 10], [0, 10], [3, 4]],
  [[2, 5], [3, 4], [5, 8], [0, 9], [1, 1], [4, 7]],
  [[1, 5], [0, 5], [2, 5], [3, 3], [4, 8], [5, 9]],
  [[2, 9], [1, 3], [4, 5], [5, 4], [0, 3], [3, 1]],
  [[1, 3], [3, 3], [5, 9], [0, 10], [4, 4], [2, 1]],
];
const BEST_KNOWN = 55;
const POPULATION = 200;
const MUTATION_RATE = 0.6;
const MAX_GENERATIONS = 300;

const randomInt = n => Math.floor(Math.random() * n);

// A chromosome lists job numbers. The k-th time a job appears means its k-th operation,
// so every ordering is a valid schedule.
function randomChromosome() {
  const c = JOBS.flatMap((ops, job) => ops.map(() => job));
  for (let i = c.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [c[i], c[j]] = [c[j], c[i]];
  }
  return c;
}

// Turn a chromosome into start times: each operation starts as soon as
// both its job and its machine are free.
function decode(chromosome) {
  const next = JOBS.map(() => 0);
  const jobFree = JOBS.map(() => 0);
  const machineFree = JOBS[0].map(() => 0);
  const blocks = [];
  for (const job of chromosome) {
    const step = next[job]++;
    const [machine, time] = JOBS[job][step];
    const start = Math.max(jobFree[job], machineFree[machine]);
    jobFree[job] = machineFree[machine] = start + time;
    blocks.push({ job, step, machine, start, time });
  }
  return { blocks, makespan: Math.max(...jobFree) };
}

const individual = genes => ({ genes, makespan: decode(genes).makespan });

// Pick three at random and keep the best.
function tournament(population) {
  let best = population[randomInt(population.length)];
  for (let i = 0; i < 2; i++) {
    const other = population[randomInt(population.length)];
    if (other.makespan < best.makespan) best = other;
  }
  return best.genes;
}

// Keep a random set of jobs in their places from parent a; fill the gaps in parent b's order.
function crossover(a, b) {
  const keep = JOBS.map(() => Math.random() < 0.5);
  const rest = b.filter(job => !keep[job]);
  return a.map(job => (keep[job] ? job : rest.shift()));
}

function mutate(genes) {
  if (Math.random() < MUTATION_RATE) {
    const i = randomInt(genes.length), j = randomInt(genes.length);
    [genes[i], genes[j]] = [genes[j], genes[i]];
  }
  return genes;
}

const byMakespan = (a, b) => a.makespan - b.makespan;

function firstPopulation() {
  return Array.from({ length: POPULATION }, () => individual(randomChromosome())).sort(byMakespan);
}

// The two best survive unchanged; the rest are replaced by children.
function nextPopulation(population) {
  const children = population.slice(0, 2);
  while (children.length < POPULATION) {
    children.push(individual(mutate(crossover(tournament(population), tournament(population)))));
  }
  return children.sort(byMakespan);
}

// ---- Drawing (skipped when this file is run outside a browser) ----
if (typeof document !== "undefined") {
  const COLOURS = ["#ff7a59", "#ffd9ce", "#8fd3ff", "#ffffff", "#ffc53d", "#c9b8ff"];
  const chart = document.getElementById("gantt");
  const bars = {};
  let scale, timer;

  JOBS.forEach((ops, job) => ops.forEach((op, step) => {
    const bar = document.createElement("i");
    bar.style.background = COLOURS[job];
    chart.append(bar);
    bars[job + "-" + step] = bar;
  }));
  const finish = document.createElement("u");
  const startLabel = document.createElement("p");
  chart.append(startLabel, finish);

  function draw(best, generation) {
    const { blocks, makespan } = decode(best.genes);
    for (const b of blocks) {
      const style = bars[b.job + "-" + b.step].style;
      style.left = (100 * b.start) / scale + "%";
      style.width = (100 * b.time) / scale + "%";
      style.top = (100 * b.machine) / 6 + "%";
    }
    finish.style.left = (100 * makespan) / scale + "%";
    document.getElementById("span").textContent = makespan;
    document.getElementById("gen").textContent = generation;
  }

  function run() {
    clearInterval(timer);
    let population = firstPopulation(), generation = 0;
    // Open on the worst of the first group so the improvement is visible.
    const worst = population[population.length - 1];
    scale = worst.makespan * 1.02;
    startLabel.textContent = "Worst random start: " + worst.makespan;
    draw(worst, 0);
    const done = () => population[0].makespan === BEST_KNOWN || generation >= MAX_GENERATIONS;
    const advance = () => { population = nextPopulation(population); generation++; };

    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      while (!done()) advance();
      draw(population[0], generation);
      return;
    }
    timer = setInterval(() => {
      if (done()) return clearInterval(timer);
      advance();
      draw(population[0], generation);
    }, 120);
  }

  document.getElementById("again").addEventListener("click", run);
  run();
}
