<script lang="ts">
  import { untrack } from 'svelte';
  import { i18n, t } from '../../../i18n/index.svelte';
  import { board, datasheetUrl, homeSide, partById, pinById } from '../../../lib/board';
  import { QUIZ_LENGTH, accepts, answersOf, shuffled } from '../../../lib/learn';
  import type { QuizQuestion, Selection } from '../../../lib/types';
  import {
    fitBoard,
    frameItems,
    markAll,
    select,
    setPickListener,
    showSide,
    ui,
  } from '../../../lib/ui.svelte';

  /**
   * Kviz: vprašanja »Kje je …?« (klik na ploščo) in vprašanja z izbiro. Po dveh napačnih poskusih
   * lahko otrok pokaže odgovor; točko dobi samo za odgovor brez pomoči.
   */
  let questions = $state<QuizQuestion[]>([]);
  let index = $state(0);
  let score = $state(0);
  let wrong = $state(0);
  let solved = $state(false);
  let revealed = $state(false);
  let feedback = $state<{ ok: boolean; text: string } | null>(null);
  let finished = $state(false);
  /** Pravilen odgovor s plošče (za ponovno oznako ob vrnitvi v učni način). */
  let picked = $state<Selection | null>(null);

  const q = $derived(questions[index]);

  function nameOf(sel: Selection): string {
    if (sel.kind === 'part') return partById.get(sel.id)?.label[i18n.lang] ?? sel.id;
    return pinById.get(sel.id)?.label ?? sel.id;
  }

  function start() {
    questions = shuffled(board.quiz).slice(0, QUIZ_LENGTH);
    index = 0;
    score = 0;
    finished = false;
    ask();
  }

  function ask() {
    wrong = 0;
    solved = false;
    revealed = false;
    feedback = null;
    picked = null;
    ui.marks = {};
    select(null);
    fitBoard();
    setPickListener(questions[index]?.type === 'find' ? onPick : null);
  }

  function onPick(sel: Selection) {
    if (!q || q.type !== 'find' || solved) return;
    if (accepts(q, sel)) {
      solved = true;
      if (!revealed) score++;
      picked = sel;
      feedback = { ok: true, text: t('learn.quiz.correctItem', { name: nameOf(sel) }) };
      ui.marks = markAll([sel], 'ok');
      setPickListener(null);
    } else {
      wrong++;
      feedback = { ok: false, text: t('learn.quiz.wrongItem', { name: nameOf(sel) }) };
    }
  }

  function chooseOption(i: number) {
    if (!q || q.type !== 'choice' || solved) return;
    if (i === q.answer) {
      solved = true;
      if (!revealed) score++;
      feedback = { ok: true, text: t('learn.quiz.correct') };
    } else {
      wrong++;
      feedback = { ok: false, text: t('learn.quiz.wrong') };
    }
  }

  function reveal() {
    if (!q) return;
    revealed = true;
    if (q.type === 'choice') {
      solved = true;
      feedback = { ok: true, text: q.options[q.answer][i18n.lang] };
      return;
    }
    showAnswers(q);
    feedback = { ok: true, text: t('learn.quiz.revealed') };
  }

  /** Pokaže pravilne odgovore na plošči (pomoč po dveh napačnih poskusih). */
  function showAnswers(question: QuizQuestion) {
    const answers = answersOf(question);
    // Če ni nobenega odgovora na prikazani strani, obrni ploščo (npr. STM32U585 je spodaj).
    if (!answers.some((a) => homeSide(a) === ui.side) && answers[0]) showSide(homeSide(answers[0]));
    ui.marks = markAll(answers, 'hint');
    frameItems(answers);
  }

  function next() {
    if (index + 1 >= questions.length) {
      finished = true;
      ui.marks = {};
      setPickListener(null);
      return;
    }
    index++;
    ask();
  }

  $effect(() => () => setPickListener(null));

  /**
   * Ob vrnitvi v učni način (D-057) kviz nadaljuje pri istem vprašanju: menjava načina je počistila izbiro,
   * oznake in poslušalca klikov (D-052), zato tu spet postavimo stanje plošče; točke, napredek in odziv ostanejo.
   * - rešeno s klikom: kliknjeni element je spet označen in izbran (Podrobnosti), plošča na njegovi strani;
   * - pokazan odgovor: oznake pomoči, prava stran in okvir odgovorov kot po kliku »Pokaži odgovor«;
   * - nerešeno vprašanje »Kje je …?«: klik na ploščo spet šteje.
   */
  $effect(() => {
    if (ui.mode !== 'learn') return;
    untrack(() => {
      if (!q || finished || q.type !== 'find') return;
      if (picked) {
        ui.marks = markAll([picked], 'ok');
        select(picked, 'board');
      } else if (revealed) showAnswers(q);
      if (!solved) setPickListener(onPick);
    });
  });
</script>

<div class="mp" data-testid="quiz">
  {#if !questions.length || finished}
    {#if finished}
      <p class="mp-feedback ok" role="status" data-testid="quiz-result">
        {t('learn.quiz.done', { score, total: questions.length })}
      </p>
    {:else}
      <p class="mp-muted">{t('learn.quiz.intro', { n: QUIZ_LENGTH })}</p>
    {/if}
    <div class="mp-actions">
      <button type="button" class="mp-btn" data-testid="quiz-start" onclick={start}>
        {finished ? t('learn.quiz.again') : t('learn.quiz.start')}
      </button>
    </div>
  {:else if q}
    <p class="meta">
      <span>{t('learn.quiz.progress', { n: index + 1, total: questions.length })}</span>
      <span data-testid="quiz-score">{t('learn.quiz.score', { score })}</span>
    </p>
    <p class="mp-question" data-testid="quiz-question" data-question={q.id}>{q.prompt[i18n.lang]}</p>
    {#if q.type === 'find'}
      <p class="mp-muted">{t('learn.quiz.clickBoard')}</p>
    {:else}
      <div class="mp-chips" role="group" aria-label={t('learn.quiz.options')}>
        {#each q.options as opt, i (i)}
          <button
            type="button"
            class="mp-chip big"
            data-option={i}
            disabled={solved}
            aria-pressed={solved && i === q.answer}
            onclick={() => chooseOption(i)}
          >
            {opt[i18n.lang]}
          </button>
        {/each}
      </div>
    {/if}
    <div aria-live="polite">
      {#if feedback}
        <p class="mp-feedback" class:ok={feedback.ok} class:no={!feedback.ok} data-testid="quiz-feedback">
          {feedback.text}
        </p>
      {/if}
      {#if solved && q.type === 'choice'}
        <p class="explain">
          {q.explain[i18n.lang]}
          <a href={datasheetUrl(q.page)} target="_blank" rel="noopener noreferrer">
            {t('compare.page', { page: q.page })} ↗
          </a>
        </p>
      {/if}
    </div>
    <div class="mp-actions">
      {#if !solved && !revealed && wrong >= 2}
        <button type="button" class="mp-btn secondary" data-testid="quiz-reveal" onclick={reveal}>
          {t('learn.quiz.reveal')}
        </button>
      {/if}
      {#if solved || revealed}
        <button type="button" class="mp-btn" data-testid="quiz-next" onclick={next}>
          {index + 1 >= questions.length ? t('learn.quiz.finish') : t('learn.quiz.next')}
        </button>
      {/if}
    </div>
  {/if}
</div>

<style>
  .meta {
    display: flex;
    justify-content: space-between;
    font-weight: 700;
    color: var(--text-muted);
  }
  .explain {
    margin-top: 0.375rem !important;
  }
</style>
