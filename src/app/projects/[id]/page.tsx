import { ProjectKanbanBoard } from "@/components/projects/ProjectKanbanBoard";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function ProjectDetailPage({ params }: PageProps) {
  const { id } = await params;
  return <ProjectKanbanBoard projectId={id} />;
}
