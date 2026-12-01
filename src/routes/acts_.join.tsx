import { createFileRoute } from "@tanstack/react-router";
import { JoinEngineers } from "@/components/EngineerForm";

export const Route = createFileRoute("/acts_/join")({
  head: () => ({ meta: [{ title: "ACTES — انضم إلى بوابة المهندسين" }] }),
  component: JoinEngineers,
});
