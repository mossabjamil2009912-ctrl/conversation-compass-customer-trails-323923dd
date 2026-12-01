import { createFileRoute } from "@tanstack/react-router";
import { AddEngineers } from "@/components/EngineerForm";

export const Route = createFileRoute("/acts_/add")({
  head: () => ({ meta: [{ title: "ACTES — إضافة مهندسين" }, { name: "robots", content: "noindex" }] }),
  component: AddEngineers,
});
