const GOAL_CARD_KEYS = ["weight", "body-fat", "fat-mass", "muscle-mass"]
const SECTION_KEYS = ["weekly-review", "nutrition", "body-composition"]

export function DashboardSkeleton() {
  return (
    <div
      className="dashboard-content dashboard-skeleton"
      role="status"
      aria-live="polite"
      data-testid="dashboard-skeleton"
    >
      <span className="sr-only">データを読み込んでいます</span>

      <div className="dashboard-skeleton-section" aria-hidden="true">
        <div className="dashboard-skeleton-heading">
          <span className="dashboard-skeleton-block dashboard-skeleton-title" />
          <span className="dashboard-skeleton-block dashboard-skeleton-caption" />
        </div>
        <div className="dashboard-skeleton-grid">
          {GOAL_CARD_KEYS.map((key) => (
            <span
              key={key}
              className="dashboard-skeleton-block dashboard-skeleton-card"
            />
          ))}
        </div>
      </div>

      {SECTION_KEYS.map((key) => (
        <div
          key={key}
          className="dashboard-skeleton-section"
          aria-hidden="true"
        >
          <div className="dashboard-skeleton-heading">
            <span className="dashboard-skeleton-block dashboard-skeleton-title" />
            <span className="dashboard-skeleton-block dashboard-skeleton-caption" />
          </div>
          <span className="dashboard-skeleton-block dashboard-skeleton-panel" />
        </div>
      ))}
    </div>
  )
}
