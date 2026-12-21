'use client'

import { List, ListOrdered } from 'lucide-react'
import { ListChecks } from 'lucide-react'
import EditorButton from './EditorButton'

interface ListActionsProps {
    onBulletList: () => void
    onOrderedList: () => void
    onChecklist?: () => void
}

const ListActions = ({ onBulletList, onOrderedList, onChecklist }: ListActionsProps) => {
    return (
        <>
            <EditorButton icon={List} onClick={onBulletList} translationKey="bullet-list" />
            <EditorButton icon={ListOrdered} onClick={onOrderedList} translationKey="ordered-list" />
            {onChecklist && (
                <EditorButton icon={ListChecks} onClick={onChecklist} translationKey="items-to-complete" />
            )}
        </>
    )
}

export default ListActions
