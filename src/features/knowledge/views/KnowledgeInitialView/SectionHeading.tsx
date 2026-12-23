type SectionHeadingProps = {
    title: string;
};

export const SectionHeading = ({ title }: SectionHeadingProps) => (
    <div className="mb-2 flex h-5 items-center">
        <h2 className="truncate text-[9px] font-bold uppercase tracking-[0.14em] text-muted-foreground">{title}</h2>
    </div>
);