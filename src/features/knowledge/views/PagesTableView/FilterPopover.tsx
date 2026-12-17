"use client";

import { Check, ChevronDown, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

export type FilterOption = {
    value: string;
    label: string;
    dotClass?: string;
};

type FilterPopoverProps = {
    label: string;
    icon: LucideIcon;
    value: string;
    options: FilterOption[];
    onChange: (value: string) => void;
};

const FilterPopover = ({ label, icon: Icon, value, options, onChange }: FilterPopoverProps) => {
    const selectedOption = options.find((option) => option.value === value);
    const isActive = value !== "all";

    return (
        <Popover>
            <PopoverTrigger asChild>
                <Button
                    type="button"
                    variant="outline"
                    className={`h-8 gap-1.5 rounded-lg px-2.5 text-[10px] ${
                        isActive
                            ? "border-primary/30 bg-primary/5 text-foreground"
                            : "border-border bg-background text-muted-foreground"
                    }`}
                >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{isActive ? selectedOption?.label ?? label : label}</span>
                    <ChevronDown className="h-3 w-3" />
                </Button>
            </PopoverTrigger>
            <PopoverContent align="start" className="w-[220px] rounded-xl p-1.5">
                <div className="max-h-[280px] space-y-0.5 overflow-y-auto">
                    {options.map((option) => (
                        <button
                            type="button"
                            key={option.value}
                            onClick={() => onChange(option.value)}
                            className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[10px] transition-colors ${
                                value === option.value
                                    ? "bg-accent text-accent-foreground"
                                    : "text-foreground hover:bg-muted"
                            }`}
                        >
                            {option.dotClass ? (
                                <span className={`h-2 w-2 rounded-full ${option.dotClass}`} />
                            ) : (
                                <span className="h-2 w-2" />
                            )}
                            <span className="min-w-0 flex-1 truncate">{option.label}</span>
                            {value === option.value && <Check className="h-3.5 w-3.5 text-primary" />}
                        </button>
                    ))}
                </div>
            </PopoverContent>
        </Popover>
    );
};

export default FilterPopover;
