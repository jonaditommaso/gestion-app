export type KnowledgeCategory = "guides" | "process" | "people" | "templates";

export type KnowledgeStatus = "draft" | "published" | "review";

export type PageComment = {
    id: string;
    author: string;
    initials: string;
    text: string;
    target: string;
    date: string;
};

export type PageVersion = {
    id: string;
    author: string;
    date: string;
    summary: string;
};

export type TaskStatus = "To do" | "Doing" | "Done";

export type Task = {
    id: string;
    title: string;
    status: TaskStatus;
    assignee: string;
    initials: string;
};

export type BlockType =
    | "paragraph"
    | "h2"
    | "h3"
    | "bulletedList"
    | "numberedList"
    | "checklist"
    | "quote"
    | "code"
    | "divider"
    | "table"
    | "image"
    | "link"
    | "task"
    | "kanban"
    | "linkedTasks"
    | "callout"
    | "toggle"
    | "columns"
    | "status"
    | "date"
    | "file"
    | "deal"
    | "kpi";

export type EditorBlock = {
    id: string;
    type: BlockType;
    text?: string;
    checked?: boolean;
    task?: Task;
    children?: EditorBlock[];
    title?: string;
    emptyTitle?: string;
    description?: string;
    createLabel?: string;
    linkLabel?: string;
};

export type KnowledgePage = {
    id: string;
    isPersisted?: boolean;
    categoryId?: string | null;
    documentType?: import("../documentVisuals").KnowledgeDocumentType;
    title: string;
    category: KnowledgeCategory;
    updated: string;
    author: string;
    responsible?: string;
    status: KnowledgeStatus;
    tags: string[];
    parentId?: string;
    favorite: boolean;
    needsReview: boolean;
    blocks: EditorBlock[];
    linkedTaskIds: string[];
    related?: string;
    backlinks: string[];
    comments: PageComment[];
    versions: PageVersion[];
    followed: boolean;
    archived: boolean;
};

export type UndocumentedProject = {
    id: string;
    name: string;
};

export type KnowledgeTemplate =
    | "blank"
    | "guide"
    | "meeting"
    | "project"
    | "proposal";

export const mentionSuggestions = [
    { type: "person", label: "Lucía Fernández", detail: "Persona" },
    { type: "person", label: "Mateo Rossi", detail: "Persona" },
    { type: "task", label: "Preparar agenda de kick-off", detail: "Tarea" },
    { type: "deal", label: "Surco Estudio", detail: "Trato" },
    { type: "client", label: "Estudio Surco", detail: "Cliente" },
];

export const mockTasks: Task[] = [
    { id: "task-1", title: "Preparar agenda de kick-off", status: "Doing", assignee: "Lucía Fernández", initials: "LF" },
    { id: "task-2", title: "Compartir brief con el equipo", status: "To do", assignee: "Mateo Rossi", initials: "MR" },
    { id: "task-3", title: "Confirmar objetivos del trimestre", status: "Done", assignee: "Valentina Cruz", initials: "VC" },
];

export const mockUndocumentedProjects: UndocumentedProject[] = [
    { id: "project-client-portal", name: "Portal de clientes" },
    { id: "project-operations", name: "Operaciones 2026" },
];

export const mockRelatedItems = [
    "Proyecto · Lanzamiento Q4",
    "Proyecto · Portal de clientes",
    "Proyecto · Operaciones 2026",
    "Deal · Surco Estudio",
];

export const mockResponsiblePeople = ["Lucía Fernández", "Mateo Rossi", "Valentina Cruz", "Sofía Bianchi"];
