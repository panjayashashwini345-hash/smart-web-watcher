import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();

crons.interval(
  "check all watchers hourly",
  { hours: 1 },
  internal.scraper.checkAllWatchers,
  {},
);

export default crons;
