import { describe, expect, test } from "vitest"
import {
  getExerciseGroups,
  getRepresentativeWorkoutSets,
  type WorkoutSet,
} from "./fitness"

function workoutSet(
  exercise: string,
  date: string,
  category = "筋力トレーニング"
): WorkoutSet {
  return {
    date,
    category,
    exercise,
    weightKg: 60,
    reps: 10,
    setCount: 3,
  }
}

describe("getExerciseGroups", () => {
  test("種目を最終実施日の降順に並べる", () => {
    const groups = getExerciseGroups([
      workoutSet("スクワット", "2026-08-10"),
      workoutSet("ベンチプレス", "2026-08-12"),
      workoutSet("デッドリフト", "2026-08-14"),
    ])

    expect(groups[0]?.exercises).toEqual([
      "デッドリフト",
      "ベンチプレス",
      "スクワット",
    ])
  })

  test("最終実施日が同じ種目は日本語名の昇順に並べる", () => {
    const groups = getExerciseGroups([
      workoutSet("ベンチプレス", "2026-08-14"),
      workoutSet("スクワット", "2026-08-14"),
      workoutSet("アームカール", "2026-08-14"),
    ])

    expect(groups[0]?.exercises).toEqual([
      "アームカール",
      "スクワット",
      "ベンチプレス",
    ])
  })

  test("同じ種目の複数セットを最新の記録1件にまとめる", () => {
    const groups = getExerciseGroups([
      workoutSet("スクワット", "2026-08-10"),
      workoutSet("ベンチプレス", "2026-08-12"),
      workoutSet("スクワット", "2026-08-14"),
    ])

    expect(groups[0]?.exercises).toEqual(["スクワット", "ベンチプレス"])
  })
})

describe("getRepresentativeWorkoutSets", () => {
  test("対象種目だけを日ごとに推定1RMが最大のセットへまとめ、同値なら重量の大きいセットを選ぶ", () => {
    const result = getRepresentativeWorkoutSets(
      [
        {
          ...workoutSet("ベンチプレス", "2026-08-14"),
          weightKg: 50,
          reps: 18,
        },
        {
          ...workoutSet("スクワット", "2026-08-14"),
          weightKg: 200,
          reps: 5,
        },
        {
          ...workoutSet("ベンチプレス", "2026-08-14"),
          weightKg: 60,
          reps: 10,
        },
        {
          ...workoutSet("ベンチプレス", "2026-08-10"),
          weightKg: 70,
          reps: 8,
        },
        {
          ...workoutSet("ベンチプレス", "2026-08-10"),
          weightKg: 60,
          reps: 12,
        },
      ],
      "ベンチプレス"
    )

    expect(result).toEqual([
      {
        ...workoutSet("ベンチプレス", "2026-08-10"),
        weightKg: 70,
        reps: 8,
        estimatedOneRepMax: 70 * (1 + 8 / 30),
      },
      {
        ...workoutSet("ベンチプレス", "2026-08-14"),
        weightKg: 60,
        reps: 10,
        estimatedOneRepMax: 60 * (1 + 10 / 30),
      },
    ])
  })
})
