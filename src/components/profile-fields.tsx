import { StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { scalesFor, type Discipline } from '@/data/grades';
import { GOAL_TEMPLATES } from '@/data/goals';
import { BODY_AREAS, BODY_AREA_LABELS, GOALS, type GoalKey } from '@/data/types';
import { withGrade, withScale, type Profile } from '@/db/profile';
import { formatYears } from '@/lib/format';
import { useTheme } from '@/hooks/use-theme';

import { Chip } from './chip';
import { IconButton } from './icon-button';
import { ScrollView } from './scroll-view';
import { Section } from './section';
import { Stepper } from './stepper';
import { Text } from './text';

/** `onChange` gets a change to apply to the latest profile, so quick taps don't undo each other. */
type FieldsProps = { profile: Profile; onChange: (update: (profile: Profile) => Profile) => void };

/** Scale and hardest grade for bouldering and routes. */
export function GradeFields({ profile, onChange }: FieldsProps) {
  return (
    <Section title="Grades" footnote="Your hardest send in the last 6 months. Routines aim climbing blocks relative to these.">
      <GradeField discipline="boulder" label="Bouldering" profile={profile} onChange={onChange} />
      <GradeField discipline="route" label="Routes (redpoint)" profile={profile} onChange={onChange} />
    </Section>
  );
}

function GradeField({ discipline, label, profile, onChange }: FieldsProps & { discipline: Discipline; label: string }) {
  const scaleKey = discipline === 'boulder' ? profile.boulderScale : profile.routeScale;
  const grade = discipline === 'boulder' ? profile.boulderGrade : profile.routeGrade;
  const scales = scalesFor(discipline);
  const scale = scales.find((s) => s.key === scaleKey) ?? scales[0];

  const setScale = (key: string) => onChange((p) => withScale(p, discipline, key));
  const setGrade = (label: string | null) => onChange((p) => withGrade(p, discipline, label));

  return (
    <View style={styles.field}>
      <Text variant="bodyStrong">{label}</Text>
      <ScrollView horizontal contentContainerStyle={styles.row} accessibilityLabel={`${label} scale`}>
        {scales.map((s) => (
          <Chip key={s.key} label={s.label} size="small" selected={s.key === scale.key} onPress={() => setScale(s.key)} />
        ))}
      </ScrollView>
      <ScrollView horizontal contentContainerStyle={styles.row} accessibilityLabel={`${label} grade`}>
        <Chip label="Not sure" size="small" selected={grade === null} onPress={() => setGrade(null)} />
        {scale.grades.map((g) => (
          <Chip key={g.label} label={g.label} size="small" selected={g.label === grade} onPress={() => setGrade(g.label)} />
        ))}
      </ScrollView>
    </View>
  );
}

/** Years climbing and training, and body weight. */
export function ExperienceFields({ profile, onChange }: FieldsProps) {
  return (
    <Section
      title="Experience"
      footnote="Harder protocols unlock with experience: hangboarding after a year of climbing, weighted max hangs after two and ~V4, campusing after three plus a year of structured training and ~V6.">
      <Row label="Climbing for">
        <Stepper
          label="Years climbing"
          display={formatYears(profile.yearsClimbing)}
          onDecrement={() => onChange((p) => ({ ...p, yearsClimbing: Math.max(0, p.yearsClimbing - (p.yearsClimbing <= 2 ? 0.5 : 1)) }))}
          onIncrement={() => onChange((p) => ({ ...p, yearsClimbing: Math.min(80, p.yearsClimbing + (p.yearsClimbing < 2 ? 0.5 : 1)) }))}
          canDecrement={profile.yearsClimbing > 0}
        />
      </Row>
      <Row label="Structured training">
        <Stepper
          label="Years of structured training"
          display={formatYears(profile.yearsTraining)}
          onDecrement={() => onChange((p) => ({ ...p, yearsTraining: Math.max(0, p.yearsTraining - 0.5) }))}
          onIncrement={() => onChange((p) => ({ ...p, yearsTraining: Math.min(80, p.yearsTraining + 0.5) }))}
          canDecrement={profile.yearsTraining > 0}
        />
      </Row>
      <Row label="Body weight">
        {profile.bodyWeightKg !== null && (
          <IconButton icon="close" label="Clear body weight" variant="plain" onPress={() => onChange((p) => ({ ...p, bodyWeightKg: null }))} />
        )}
        <Stepper
          label="Body weight"
          display={profile.bodyWeightKg === null ? 'Not set' : `${profile.bodyWeightKg} kg`}
          onDecrement={() => onChange((p) => ({ ...p, bodyWeightKg: p.bodyWeightKg === null ? 70 : Math.max(30, p.bodyWeightKg - 1) }))}
          onIncrement={() => onChange((p) => ({ ...p, bodyWeightKg: p.bodyWeightKg === null ? 70 : Math.min(200, p.bodyWeightKg + 1) }))}
        />
      </Row>
    </Section>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={styles.inline}>
      <Text variant="body" style={styles.flex}>
        {label}
      </Text>
      {children}
    </View>
  );
}

/** Goals to train, ranked: the top one is suggested first. */
export function GoalFields({ profile, onChange }: FieldsProps) {
  const theme = useTheme();
  const others = GOALS.filter((g) => !profile.goals.includes(g));
  const move = (goal: GoalKey, delta: number) =>
    onChange((p) => {
      const index = p.goals.indexOf(goal);
      if (index === -1) return p;
      const goals = p.goals.filter((g) => g !== goal);
      goals.splice(Math.max(0, index + delta), 0, goal);
      return { ...p, goals };
    });
  const add = (goal: GoalKey) => onChange((p) => (p.goals.includes(goal) ? p : { ...p, goals: [...p.goals, goal] }));
  const remove = (goal: GoalKey) => onChange((p) => ({ ...p, goals: p.goals.filter((g) => g !== goal) }));

  return (
    <Section title="Goals" footnote="Ranked. Sessions suggest your top goal, or the next one if you trained it last time.">
      <View style={styles.goals}>
        {profile.goals.map((goal, i) => (
          <View key={goal} style={[styles.goal, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Text variant="stat" color="tint" style={styles.rank}>
              {i + 1}
            </Text>
            <Text variant="body" style={styles.flex}>
              {GOAL_TEMPLATES[goal].label}
            </Text>
            <IconButton icon="keyboard_arrow_up" label={`Move ${GOAL_TEMPLATES[goal].label} up`} variant="plain" disabled={i === 0} onPress={() => move(goal, -1)} />
            <IconButton
              icon="keyboard_arrow_down"
              label={`Move ${GOAL_TEMPLATES[goal].label} down`}
              variant="plain"
              disabled={i === profile.goals.length - 1}
              onPress={() => move(goal, 1)}
            />
            <IconButton icon="close" label={`Remove ${GOAL_TEMPLATES[goal].label}`} variant="plain" onPress={() => remove(goal)} />
          </View>
        ))}
      </View>
      {others.length > 0 && (
        <View style={styles.wrap}>
          {others.map((goal) => (
            <Chip key={goal} label={`+ ${GOAL_TEMPLATES[goal].label}`} size="small" selected={false} onPress={() => add(goal)} />
          ))}
        </View>
      )}
    </Section>
  );
}

/** Areas to go easy on: exercises straining them are left out. */
export function AvoidFields({ profile, onChange }: FieldsProps) {
  return (
    <Section title="Go easy on" footnote="Exercises that load these moderately or more are left out. See a physio for anything that hurts.">
      <View style={styles.wrap}>
        {BODY_AREAS.map((area) => {
          const selected = profile.avoid.includes(area);
          return (
            <Chip
              key={area}
              label={BODY_AREA_LABELS[area]}
              check
              size="small"
              selected={selected}
              onPress={() =>
                onChange((p) => ({ ...p, avoid: p.avoid.includes(area) ? p.avoid.filter((a) => a !== area) : [...p.avoid, area] }))
              }
            />
          );
        })}
      </View>
    </Section>
  );
}

const styles = StyleSheet.create({
  field: { gap: Spacing.sm },
  row: { gap: Spacing.sm, paddingRight: Spacing.screen },
  inline: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  flex: { flex: 1 },
  goals: { gap: 6 },
  goal: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs, paddingLeft: 14, borderRadius: 12, borderWidth: StyleSheet.hairlineWidth },
  rank: { fontSize: 18, minWidth: 20 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
});
