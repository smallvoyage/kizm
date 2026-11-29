import "server-only"

import { cacheLife, cacheTag } from "next/cache"

import { FITNESS_LOGS_CACHE_TAG } from "@/lib/cache-tags"
import type { FitnessLog, WorkoutSet } from "@/lib/fitness"
import {
  type DaysResult,
  FitnessDataError,
  type FitnessDataSource,
} from "@/lib/fitness-data"
import { createNotionClient } from "@/lib/notion-client"
import { toFitnessDataError } from "@/lib/notion-errors"
import {
  mapNotionPageToFitnessLog,
  mapNotionPageToWorkoutSet,
  NOTION_DAY_PROPERTY_NAMES,
} from "@/lib/notion-mapper"
import { queryAllFullPages } from "@/lib/notion-pagination/notion-pagination"
import {
  validateDaysDataSourceSchema,
  validateWorkoutsDataSourceSchema,
} from "@/lib/notion-schema"

const FITNESS_HISTORY_DAYS = 84
const DAY_IN_MILLISECONDS = 24 * 60 * 60 * 1000

const schemaValidationPromises = new Map<string, Promise<void>>()

function getRequiredEnvironmentVariable(name: string): string {
  const value = process.env[name]?.trim()
  if (!value) {
    throw new FitnessDataError(
      `${name} が設定されていません。.env.local またはVercelの環境変数を確認してください。`
    )
  }
  return value
}

async function ensureValidDataSourceSchema(
  notion: ReturnType<typeof createNotionClient>,
  dataSourceId: string,
  validate: (properties: Record<string, { type: string }>) => void
) {
  const existingValidation = schemaValidationPromises.get(dataSourceId)
  if (existingValidation) {
    return existingValidation
  }

  const validation = notion.dataSources
    .retrieve({ data_source_id: dataSourceId })
    .then((dataSource) => validate(dataSource.properties))
  schemaValidationPromises.set(dataSourceId, validation)

  try {
    await validation
  } catch (error: unknown) {
    if (schemaValidationPromises.get(dataSourceId) === validation) {
      schemaValidationPromises.delete(dataSourceId)
    }
    throw error
  }
}

function getHistoryStartDate() {
  const referenceDate = new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone: "Asia/Tokyo",
  }).format(new Date())
  const referenceTime = new Date(`${referenceDate}T00:00:00Z`).getTime()
  const cutoffTime =
    referenceTime - (FITNESS_HISTORY_DAYS - 1) * DAY_IN_MILLISECONDS
  const cutoffDay = new Date(cutoffTime).getUTCDay()
  const daysSinceMonday = (cutoffDay + 6) % 7

  return new Date(cutoffTime - daysSinceMonday * DAY_IN_MILLISECONDS)
    .toISOString()
    .slice(0, 10)
}

// サーバーレス環境ではインスタンスごとのメモリキャッシュがほぼ再利用されないため、
// インスタンス間で共有されるremote cacheに載せて初期表示でNotionを待たないようにする。
// cache handler未設定の環境では従来どおりメモリキャッシュとして動作する。
async function fetchFitnessLogs(daysDataSourceId: string): Promise<DaysResult> {
  "use cache: remote"
  cacheLife({ revalidate: 300 })
  cacheTag(FITNESS_LOGS_CACHE_TAG)

  const notion = createNotionClient()
  const historyStartDate = getHistoryStartDate()

  try {
    await ensureValidDataSourceSchema(
      notion,
      daysDataSourceId,
      validateDaysDataSourceSchema
    )

    const pages = await queryAllFullPages(notion.dataSources.query, {
      data_source_id: daysDataSourceId,
      page_size: 100,
      filter: {
        property: NOTION_DAY_PROPERTY_NAMES.date,
        date: { on_or_after: historyStartDate },
      },
      sorts: [
        {
          property: NOTION_DAY_PROPERTY_NAMES.date,
          direction: "ascending",
        },
      ],
    })

    if (pages.length === 0) {
      const olderResponse = await notion.dataSources.query({
        data_source_id: daysDataSourceId,
        page_size: 1,
        filter: {
          property: NOTION_DAY_PROPERTY_NAMES.date,
          date: { before: historyStartDate },
        },
      })

      return {
        logs: [],
        hasOlderLogs: olderResponse.results.length > 0,
      }
    }

    return {
      logs: pages
        .map(mapNotionPageToFitnessLog)
        .filter((log): log is FitnessLog => log !== null),
      hasOlderLogs: false,
    }
  } catch (error: unknown) {
    throw toFitnessDataError(error, "Days")
  }
}

async function fetchWorkoutSets(
  workoutsDataSourceId: string
): Promise<WorkoutSet[]> {
  "use cache: remote"
  cacheLife({ revalidate: 300 })
  cacheTag(FITNESS_LOGS_CACHE_TAG)

  const notion = createNotionClient()

  try {
    await ensureValidDataSourceSchema(
      notion,
      workoutsDataSourceId,
      validateWorkoutsDataSourceSchema
    )

    const pages = await queryAllFullPages(notion.dataSources.query, {
      data_source_id: workoutsDataSourceId,
      page_size: 100,
    })

    return pages
      .map(mapNotionPageToWorkoutSet)
      .filter((set): set is WorkoutSet => set !== null)
      .sort((a, b) => a.date.localeCompare(b.date))
  } catch (error: unknown) {
    throw toFitnessDataError(error, "Workouts")
  }
}

export const notionFitnessDataSource: FitnessDataSource = {
  async getDay(date) {
    const dataSourceId = getRequiredEnvironmentVariable(
      "NOTION_DAYS_DATA_SOURCE_ID"
    )
    const notion = createNotionClient()
    try {
      await ensureValidDataSourceSchema(
        notion,
        dataSourceId,
        validateDaysDataSourceSchema
      )
      const pages = await queryAllFullPages(notion.dataSources.query, {
        data_source_id: dataSourceId,
        page_size: 100,
        filter: {
          property: NOTION_DAY_PROPERTY_NAMES.date,
          date: { equals: date },
        },
      })
      const logs = pages
        .map(mapNotionPageToFitnessLog)
        .filter((log): log is FitnessLog => log !== null && log.date === date)
      if (logs.length > 1)
        throw new FitnessDataError(
          "同じ日付の記録が複数あります。NotionのDaysを確認してください。"
        )
      return logs[0] ?? null
    } catch (error: unknown) {
      throw toFitnessDataError(error, "Days")
    }
  },
  getDays: () =>
    fetchFitnessLogs(
      getRequiredEnvironmentVariable("NOTION_DAYS_DATA_SOURCE_ID")
    ),
  getWorkouts: () =>
    fetchWorkoutSets(
      getRequiredEnvironmentVariable("NOTION_WORKOUTS_DATA_SOURCE_ID")
    ),
}
