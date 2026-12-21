import { DndContext, closestCenter, DragEndEvent, PointerSensor, useSensor, useSensors } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy, useSortable } from '@dnd-kit/sortable'
import { useState } from 'react'
import { useGroupsStore } from '../../stores/groups-store'
import { useConfigsStore } from '../../stores/configs-store'
import { scanPresets } from '../../lib/presets'
import { createGroup, createConfig } from '../../lib/api'
import { useT } from '../../lib/i18n'
import type { ConfigEntry, Group } from '../../../../shared/types'

interface SidebarProps {
  onOpenEditor: (configId: string) => void
  onOpenTerminal: (path: string) => void
  onOpenInWorkspace: (configId: string) => void
}

export function Sidebar({ onOpenEditor, onOpenTerminal, onOpenInWorkspace }: SidebarProps) {
  const { groups, load: loadGroups, removeGroup, renameGroup, moveGroup } = useGroupsStore()
  const { configs, load: loadConfigs, remove: removeConfig, rename: renameConfig, move: moveConfig } = useConfigsStore()
  const t = useT()
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set())
  const [showCreate, setShowCreate] = useState(false)
  const [title, setTitle] = useState('')
  const [showCreateConfig, setShowCreateConfig] = useState(false)
  const [configTitle, setConfigTitle] = useState('')
  const [configPath, setConfigPath] = useState('')
  const [configGroupId, setConfigGroupId] = useState('')
  const [scanStatus, setScanStatus] = useState<string | null>(null)
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }))

  const toggleCollapsed = (id: string): void => {
    setCollapsed((current) => {
      const next = new Set(current)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event
    if (!over || !active.data.current) return
    const type = active.data.current.type
    if (type === 'group') {
      moveGroup(String(active.id), String(over.id))
    } else if (type === 'config') {
      moveConfig(String(active.id), String(over.id))
    }
  }

  const submitCreate = async () => {
    const trimmed = title.trim()
    if (!trimmed) return
    await createGroup(trimmed)
    setTitle('')
    setShowCreate(false)
    await loadGroups()
  }

  const handleScan = async () => {
    setScanStatus(t('scanning'))
    try {
      const found = await scanPresets()
      const knownPaths = new Set(configs.map((c) => c.path))
      const allGroups = [...groups]
      let added = 0
      for (const candidate of found) {
        if (knownPaths.has(candidate.path)) continue
        let group = allGroups.find((g) => g.title === candidate.groupKey)
        if (!group && candidate.groupKey) {
          group = await createGroup(candidate.groupKey)
          allGroups.push(group)
        }
        await createConfig({
          title: candidate.title,
          path: candidate.path,
          groupId: group?.id ?? null,
        })
        knownPaths.add(candidate.path)
        added += 1
      }
      await loadGroups()
      await loadConfigs()
      setScanStatus(t('foundAdded', found.length, added))
    } catch (e) {
      setScanStatus(e instanceof Error ? e.message : String(e))
    }
  }

  const submitCreateConfig = async () => {
    const trimmedTitle = configTitle.trim()
    const trimmedPath = configPath.trim()
    if (!trimmedTitle || !trimmedPath) return
    await createConfig({
      title: trimmedTitle,
      path: trimmedPath,
      groupId: configGroupId || null,
    })
    setConfigTitle('')
    setConfigPath('')
    setConfigGroupId('')
    setShowCreateConfig(false)
    await loadConfigs()
  }

  const ungrouped = configs.filter((c) => !c.groupId)

  return (
    <aside className="flex h-full w-64 shrink-0 flex-col border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
      <div className="flex h-14 shrink-0 items-center border-b border-slate-200 px-4 text-sm font-semibold dark:border-slate-800">
        Config Hub
      </div>
      <div className="flex items-center justify-between px-3 py-2">
        <span className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
          {t('groups')}
        </span>
        <button
          type="button"
          onClick={() => setShowCreate(true)}
          title="New group"
          className="rounded-md border border-slate-300 px-2 py-0.5 text-sm text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          +
        </button>
      </div>
      <div className="flex items-center gap-2 px-3 pb-1">
        <button
          type="button"
          onClick={() => void handleScan()}
          className="rounded-md border border-slate-300 px-2 py-0.5 text-xs text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          {t('scan')}
        </button>
        <button
          type="button"
          onClick={() => setShowCreateConfig(true)}
          className="rounded-md border border-slate-300 px-2 py-0.5 text-xs text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          {t('configButton')}
        </button>
      </div>
      {scanStatus ? (
        <div className="px-3 pb-1 text-[10px] text-slate-400">{scanStatus}</div>
      ) : null}
      <div className="min-h-0 flex-1 overflow-y-auto px-1 pb-2">
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={groups.map((g) => g.id)} strategy={verticalListSortingStrategy}>
            {groups.map((group) => (
              <div key={group.id}>
                <GroupRow
                  group={group}
                  collapsed={collapsed.has(group.id)}
                  onToggle={() => toggleCollapsed(group.id)}
                  onRemove={() => void removeGroup(group.id)}
                  onRename={(next) => void renameGroup(group.id, next)}
                />
                {!collapsed.has(group.id) ? (
                  <SortableContext
                    items={configs.filter((c) => c.groupId === group.id).map((c) => c.id)}
                    strategy={verticalListSortingStrategy}
                  >
                    {configs.filter((c) => c.groupId === group.id).map((config) => (
                      <ConfigRow
                        key={config.id}
                        config={config}
                        onRemove={() => void removeConfig(config.id)}
                        onRename={(next) => void renameConfig(config.id, next)}
                        onOpenEditor={() => onOpenEditor(config.id)}
                        onOpenTerminal={() => onOpenTerminal(config.path)}
                        onOpenInWorkspace={() => onOpenInWorkspace(config.id)}
                      />
                    ))}
                  </SortableContext>
                ) : null}
              </div>
            ))}
          </SortableContext>
          {ungrouped.length > 0 ? (
            <div className="mt-2 px-2 text-[10px] uppercase tracking-wide text-slate-400">{t('ungrouped')}</div>
          ) : null}
          <SortableContext items={ungrouped.map((c) => c.id)} strategy={verticalListSortingStrategy}>
            {ungrouped.map((config) => (
              <ConfigRow
                key={config.id}
                config={config}
                onRemove={() => void removeConfig(config.id)}
                onRename={(next) => void renameConfig(config.id, next)}
                onOpenEditor={() => onOpenEditor(config.id)}
                onOpenTerminal={() => onOpenTerminal(config.path)}
                onOpenInWorkspace={() => onOpenInWorkspace(config.id)}
              />
            ))}
          </SortableContext>
        </DndContext>
      </div>

      {showCreateConfig ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="w-full max-w-sm rounded-lg bg-white p-6 shadow-xl dark:bg-slate-900">
            <h2 className="text-base font-semibold">{t('newConfig')}</h2>
            <input
              autoFocus
              value={configTitle}
              onChange={(e) => setConfigTitle(e.target.value)}
              placeholder={t('title')}
              className="mt-3 w-full rounded-md border border-slate-300 px-2 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
            <input
              value={configPath}
              onChange={(e) => setConfigPath(e.target.value)}
              placeholder={t('pathPlaceholder')}
              className="mt-2 w-full rounded-md border border-slate-300 px-2 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
            <select
              value={configGroupId}
              onChange={(e) => setConfigGroupId(e.target.value)}
              className="mt-2 w-full rounded-md border border-slate-300 px-2 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800"
            >
              <option value="">{t('noGroup')}</option>
              {groups.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.title}
                </option>
              ))}
            </select>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowCreateConfig(false)}
                className="rounded-md border border-slate-300 px-3 py-1.5 text-sm"
              >
                {t('cancel')}
              </button>
              <button
                type="button"
                onClick={() => void submitCreateConfig()}
                className="rounded-md bg-slate-900 px-3 py-1.5 text-sm text-white dark:bg-slate-100 dark:text-slate-900"
              >
                {t('create')}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {showCreate ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="w-full max-w-sm rounded-lg bg-white p-6 shadow-xl dark:bg-slate-900">
            <h2 className="text-base font-semibold">{t('newGroup')}</h2>
            <input
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t('groupTitle')}
              className="mt-3 w-full rounded-md border border-slate-300 px-2 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="rounded-md border border-slate-300 px-3 py-1.5 text-sm"
              >
                {t('cancel')}
              </button>
              <button
                type="button"
                onClick={() => void submitCreate()}
                className="rounded-md bg-slate-900 px-3 py-1.5 text-sm text-white dark:bg-slate-100 dark:text-slate-900"
              >
                {t('create')}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </aside>
  )
}

interface GroupRowProps {
  group: Group
  collapsed: boolean
  onToggle: () => void
  onRemove: () => void
  onRename: (title: string) => void
}

function GroupRow({ group, collapsed, onToggle, onRemove, onRename }: GroupRowProps) {
  const t = useT()
  const { attributes, listeners, setNodeRef, transform, isDragging } = useSortable({
    id: group.id,
    data: { type: 'group' },
  })
  return (
    <div
      ref={setNodeRef}
      style={transform ? { opacity: isDragging ? 0.5 : 1 } : undefined}
      {...attributes}
      {...listeners}
      onDoubleClick={() => {
        const next = window.prompt(t('renameGroup'), group.title)
        if (next !== null) {
          onRename(next.trim())
        }
      }}
      className="flex cursor-grab items-center rounded-md px-2 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
    >
      <button
        type="button"
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => {
          e.stopPropagation()
          onToggle()
        }}
        className="mr-1 inline-flex w-4 shrink-0 items-center justify-center text-xs text-slate-500 hover:text-slate-900 dark:hover:text-slate-100"
        title={collapsed ? t('expand') : t('collapse')}
      >
        {collapsed ? '▸' : '▾'}
      </button>
      <span className="min-w-0 flex-1 truncate">{group.title}</span>
      <button
        type="button"
        onPointerDown={(e) => e.stopPropagation()}
        onClick={onRemove}
        className="ml-1 text-xs text-red-500"
        title={t('deleteGroup')}
      >
        ×
      </button>
    </div>
  )
}

interface ConfigRowProps {
  config: ConfigEntry
  onRemove: () => void
  onRename: (title: string) => void
  onOpenEditor: () => void
  onOpenTerminal: () => void
  onOpenInWorkspace: () => void
}

function ConfigRow({
  config,
  onRemove,
  onRename,
  onOpenEditor,
  onOpenTerminal,
  onOpenInWorkspace,
}: ConfigRowProps) {
  const t = useT()
  const { attributes, listeners, setNodeRef, transform, isDragging } = useSortable({
    id: config.id,
    data: { type: 'config' },
  })
  return (
    <div
      ref={setNodeRef}
      style={transform ? { opacity: isDragging ? 0.5 : 1 } : undefined}
      {...attributes}
      {...listeners}
      onClick={(e) => {
        if (e.detail > 1) return // let double-click rename without opening the editor
        onOpenEditor()
      }}
      onDoubleClick={() => {
        const next = window.prompt(t('renameConfig'), config.title)
        if (next !== null) {
          onRename(next.trim())
        }
      }}
      className="ml-4 flex cursor-grab items-center rounded-md px-2 py-1.5 text-sm text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
      title={t('clickToEdit')}
    >
      <span className="min-w-0 flex-1 truncate">{config.title}</span>
      <span className="ml-1 flex shrink-0 items-center gap-1">
        <button
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation()
            onOpenInWorkspace()
          }}
          className="text-xs text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
          title={t('openInWorkspace')}
        >
          +
        </button>
        <button
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation()
            onOpenTerminal()
          }}
          className="text-xs text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
          title={t('openInTerminal')}
        >
          ▣
        </button>
        <button
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation()
            onRemove()
          }}
          className="text-xs text-red-500"
          title={t('deleteConfig')}
        >
          ×
        </button>
      </span>
    </div>
  )
}
