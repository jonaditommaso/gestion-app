'use client'

import { List, ListOrdered } from 'lucide-react'
import { ListChecks } from 'lucide-react'
import EditorButton from './EditorButton'

interface ListActionsProps {
    onBulletList: () => void
    onOrderedList: () => void
    onChecklist?: () => void
    isChecklistActive?: boolean
}

const ListActions = ({ onBulletList, onOrderedList, onChecklist, isChecklistActive = false }: ListActionsProps) => {
    return (
        <>
            <EditorButton icon={List} onClick={onBulletList} translationKey="bullet-list" />
            <EditorButton icon={ListOrdered} onClick={onOrderedList} translationKey="ordered-list" />
            {onChecklist && (
                <EditorButton
                    icon={ListChecks}
                    onClick={onChecklist}
                    translationKey="items-to-complete"
                    isActive={isChecklistActive}
                />
            )}
        </>
    )
}

export default ListActions
