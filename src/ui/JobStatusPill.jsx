import { displayJobStatusForUi } from "../utils/jobMatch";
import { StatusPill } from "./StatusPill";

/**
 * Job lifecycle pill — maps structured jobs to "Structured" (progress lives in Match column).
 * @param {{ job: Record<string, unknown> }} props
 */
export function JobStatusPill({ job }) {
  return <StatusPill value={displayJobStatusForUi(job)} />;
}