import { AppLogo } from '@/components/brand/AppLogo';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Info, Plus, TrendingUp } from 'lucide-react';
import { ExplainPlanModal } from '@/components/dashboard/ExplainPlanModal';
import { ProgressRing } from '@/components/ui/ProgressRing';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { SmartSuggestions } from '@/components/dashboard/SmartSuggestions';
import { WaterTracker } from '@/components/dashboard/WaterTracker';
import { ActivityCard } from '@/components/dashboard/ActivityCard';
import { MealRecommendations } from '@/components/dashboard/MealRecommendations';
import { DailyAIInsight } from '@/components/dashboard/DailyAIInsight';
import { WeeklyCheckInCard } from '@/components/dashboard/WeeklyCheckInCard';
import { NaturalnessMixCard } from '@/components/dashboard/NaturalnessMixCard';
import { MealSection } from '@/components/diary/MealSection';
import { Button } from '@/components/ui/Button';
import { useTargets } from '@/hooks/useTargets';
import { useDiaryForDate, MEAL_TYPES } from '@/hooks/useDiary';
import { todayISO } from '@/utils/date';
import { formatKcal } from '@/utils/format';
import { greeting } from '@/utils/mealTime';

export function DashboardPage() {
  const date = todayISO();
  const { targets } = useTargets();
  const diary = useDiaryForDate(date);
  const [explainOpen, setExplainOpen] = useState(false);

  const todayLabel = new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' });

  return (
    <div className="space-y-7 pb-6">
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <AppLogo size={44} className="shrink-0 drop-shadow-md lg:hidden" />
          <div>
            <p className="text-sm text-muted">
              {greeting()} 👋 · {todayLabel}
            </p>
            <h1 className="text-2xl font-bold text-fg">Today</h1>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Link
            to="/stats"
            aria-label="Statistics"
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-surface text-muted shadow-card transition hover:text-fg"
          >
            <TrendingUp size={17} />
          </Link>
          <Link
            to="/add"
            className="hidden items-center gap-1.5 rounded-xl bg-primary-500 px-4 py-2.5 text-sm font-semibold text-white shadow-card transition hover:bg-primary-600 active:scale-95 sm:flex"
          >
            <Plus size={16} />
            Add Food
          </Link>
        </div>
      </header>

      {/* One summary card: calories left, then protein / carbs / fat — everything needed at a glance */}
      <div className="rounded-xl2 bg-surface p-5 shadow-card">
        <div className="flex w-full items-center justify-between text-sm">
          <div>
            <p className="font-bold tabular-nums text-fg">{formatKcal(diary.totals.calories)}</p>
            <p className="text-xs text-muted">🔥 eaten</p>
          </div>
          <Link to="/nutrition" className="text-xs font-semibold text-primary-600 hover:underline">
            My targets →
          </Link>
          <div className="text-right">
            <p className="font-bold tabular-nums text-fg">{formatKcal(targets.calories)}</p>
            <p className="text-xs text-muted">🎯 goal</p>
          </div>
        </div>

        <div className="mt-2 flex justify-center">
          <ProgressRing consumed={diary.totals.calories} goal={targets.calories} />
        </div>

        <div className="mt-4 space-y-3">
          <MacroRow emoji="🥩" label="Protein" consumed={diary.totals.proteinG} goal={targets.proteinG} color="#F97316" highlight />
          <MacroRow emoji="🍚" label="Carbs" consumed={diary.totals.carbsG} goal={targets.carbsG} color="#3B82F6" />
          <MacroRow emoji="🥑" label="Fat" consumed={diary.totals.fatG} goal={targets.fatG} color="#F59E0B" />
        </div>

        <button
          onClick={() => setExplainOpen(true)}
          className="mx-auto mt-4 flex items-center gap-1 text-xs font-medium text-muted hover:text-primary-600"
        >
          <Info size={12} />
          How were my targets calculated?
        </button>

        <Link to="/add" className="mt-4 block w-full sm:hidden">
          <Button fullWidth size="lg" icon={<Plus size={18} />}>
            Add Food
          </Button>
        </Link>
      </div>

      <ExplainPlanModal open={explainOpen} onClose={() => setExplainOpen(false)} />

      <WeeklyCheckInCard />

      <SmartSuggestions totals={diary.totals} targets={targets} hasEntries={diary.entries.length > 0} />

      <DailyAIInsight />

      {/* Meals — what was eaten today comes right after the summary */}
      <div className="space-y-6">
        {MEAL_TYPES.map((mt) => (
          <MealSection key={mt} mealType={mt} entries={diary.byMeal[mt]} totals={diary.mealTotals[mt]} date={date} />
        ))}
      </div>

      <WaterTracker />

      <MealRecommendations totals={diary.totals} targets={targets} date={date} />

      <NaturalnessMixCard entries={diary.entries} />

      <ActivityCard />
    </div>
  );
}

/** One macro: eaten / goal, a bar, and how much is left (or over) — protein shown more prominently. */
function MacroRow({ emoji, label, consumed, goal, color, highlight }: { emoji: string; label: string; consumed: number; goal: number; color: string; highlight?: boolean }) {
  const left = Math.round(goal - consumed);
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2">
        <p className={`flex items-center gap-1.5 ${highlight ? 'text-sm font-bold' : 'text-xs font-semibold'} text-fg`}>
          <span>{emoji}</span>
          {label}
          <span className="font-semibold tabular-nums text-muted">
            {Math.round(consumed)} / {Math.round(goal)}g
          </span>
        </p>
        <p className={`text-xs font-semibold tabular-nums ${left >= 0 ? 'text-muted' : 'text-amber-600'}`}>{left >= 0 ? `${left}g left` : `${-left}g over`}</p>
      </div>
      <ProgressBar value={consumed} max={goal} color={color} className={highlight ? 'mt-1.5' : 'mt-1'} />
    </div>
  );
}
