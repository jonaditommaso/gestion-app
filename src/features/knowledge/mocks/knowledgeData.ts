export type KnowledgeCategory = "guides" | "process" | "people" | "templates";

export type KnowledgeStatus = "draft" | "published" | "review";

export type KnowledgeSpace = {
    id: string;
    name: string;
};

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
};

export type KnowledgePage = {
    id: string;
    isPersisted?: boolean;
    documentType?: import("../documentVisuals").KnowledgeDocumentType;
    title: string;
    category: KnowledgeCategory;
    updated: string;
    author: string;
    responsible?: string;
    status: KnowledgeStatus;
    tags: string[];
    spaceId: string;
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
    | "playbook"
    | "project";

export const initialKnowledgeSpaces: KnowledgeSpace[] = [
    { id: "general", name: "General" },
    { id: "sales", name: "Ventas" },
];

export const mentionSuggestions = [
    { type: "person", label: "Lucía Fernández", detail: "Persona" },
    { type: "person", label: "Mateo Rossi", detail: "Persona" },
    { type: "page", label: "Cómo arrancar un proyecto", detail: "Página" },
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

export const initialKnowledgePages: KnowledgePage[] = [
    {
        id: "getting-started",
        documentType: "guide",
        title: "Cómo arrancar un proyecto",
        category: "guides",
        updated: "two-hours",
        author: "Lucía Fernández",
        responsible: "Lucía Fernández",
        status: "review",
        tags: ["kick-off", "inicio"],
        spaceId: "general",
        favorite: true,
        needsReview: true,
        blocks: [
            { id: "start-1", type: "paragraph", text: "Un buen inicio no necesita más reuniones: necesita que todos compartamos el mismo contexto." },
            { id: "start-2", type: "h2", text: "Antes del kick-off" },
            { id: "start-3", type: "paragraph", text: "Dejá claro qué queremos conseguir, quiénes participan y qué decisiones necesitamos tomar. Si algo todavía es una hipótesis, nombralo como tal." },
            { id: "start-4", type: "bulletedList", text: "Definí el resultado esperado en una frase." },
            { id: "start-5", type: "bulletedList", text: "Compartí los antecedentes y materiales disponibles." },
            { id: "start-6", type: "checklist", text: "Invitaciones enviadas a las personas clave", checked: true },
            { id: "start-7", type: "checklist", text: "Agenda compartida con anticipación" },
            { id: "start-8", type: "task", task: mockTasks[0] },
            { id: "start-9", type: "quote", text: "El contexto correcto convierte una reunión en un buen punto de partida." },
            { id: "start-10", type: "h2", text: "Durante la primera semana" },
            { id: "start-11", type: "paragraph", text: "Cerrá cada conversación con próximos pasos, responsables y una fecha. La página puede crecer a medida que aprendemos." },
        ],
        linkedTaskIds: ["task-1", "task-2"],
        related: "Proyecto · Lanzamiento Q4",
        backlinks: ["Notas de reunión · Kick-off", "Playbook · Inicio de proyecto"],
        comments: [
            { id: "comment-1", author: "Mateo Rossi", initials: "MR", text: "Sumaría un ejemplo para equipos pequeños.", target: "Antes del kick-off", date: "hace 2 horas" },
        ],
        versions: [
            { id: "version-1", author: "Lucía Fernández", date: "hace 2 horas", summary: "Ajustó los pasos del kick-off" },
            { id: "version-2", author: "Mateo Rossi", date: "hace 3 días", summary: "Agregó contexto del proyecto" },
        ],
        followed: true,
        archived: false,
    },
    {
        id: "sales-playbook",
        documentType: "playbook",
        title: "Del primer hola a la firma",
        category: "process",
        updated: "yesterday",
        author: "Mateo Rossi",
        responsible: "Mateo Rossi",
        status: "published",
        tags: ["ventas", "proceso"],
        spaceId: "sales",
        favorite: true,
        needsReview: false,
        blocks: [
            { id: "sales-1", type: "paragraph", text: "Un ritmo claro para acompañar una buena conversación, desde el primer contacto hasta el próximo paso." },
            { id: "sales-2", type: "h2", text: "Antes de conversar" },
            { id: "sales-3", type: "numberedList", text: "Entendé qué está construyendo el prospecto." },
            { id: "sales-4", type: "numberedList", text: "Revisá el contexto y acordá el objetivo de la llamada." },
            { id: "sales-5", type: "h2", text: "Después de cada llamada" },
            { id: "sales-6", type: "paragraph", text: "Registrá el próximo paso, la persona responsable y una fecha estimada. Un siguiente paso concreto vale más que una nota perfecta." },
        ],
        linkedTaskIds: ["task-3"],
        related: "Deal · Surco Estudio",
        backlinks: ["Guía · Cómo arrancar un proyecto"],
        comments: [],
        versions: [{ id: "version-3", author: "Mateo Rossi", date: "ayer", summary: "Publicó el playbook" }],
        followed: false,
        archived: false,
    },
    {
        id: "team-handbook",
        documentType: "team",
        title: "Cómo trabajamos en equipo",
        category: "people",
        updated: "three-days",
        author: "Valentina Cruz",
        responsible: "Valentina Cruz",
        status: "published",
        tags: ["equipo"],
        spaceId: "general",
        parentId: "getting-started",
        favorite: false,
        needsReview: false,
        blocks: [
            { id: "team-1", type: "paragraph", text: "Una guía breve para que el trabajo compartido sea más simple, claro y sostenible." },
            { id: "team-2", type: "h2", text: "Acuerdos de trabajo" },
            { id: "team-3", type: "bulletedList", text: "Compartimos el contexto antes de pedir una decisión." },
            { id: "team-4", type: "bulletedList", text: "Dejamos los acuerdos importantes por escrito." },
            { id: "team-5", type: "bulletedList", text: "Pedimos ayuda temprano cuando algo se traba." },
        ],
        linkedTaskIds: [],
        backlinks: ["Guía · Cómo arrancar un proyecto"],
        comments: [],
        versions: [],
        followed: false,
        archived: false,
    },
    {
        id: "meeting-notes",
        documentType: "meeting",
        title: "Notas de reunión",
        category: "templates",
        updated: "last-week",
        author: "Sofía Bianchi",
        responsible: "Sofía Bianchi",
        status: "draft",
        tags: ["reuniones"],
        spaceId: "general",
        parentId: "team-handbook",
        favorite: false,
        needsReview: false,
        blocks: [
            { id: "meeting-1", type: "h2", text: "Objetivo" },
            { id: "meeting-2", type: "paragraph", text: "¿Qué necesitamos resolver o entender en esta reunión?" },
            { id: "meeting-3", type: "h2", text: "Acuerdos" },
            { id: "meeting-4", type: "checklist", text: "Acuerdo y persona responsable" },
            { id: "meeting-5", type: "h2", text: "Próximos pasos" },
            { id: "meeting-6", type: "paragraph", text: "Sumá tareas con responsable y fecha." },
        ],
        linkedTaskIds: [],
        backlinks: [],
        comments: [],
        versions: [],
        followed: false,
        archived: false,
    },
];
