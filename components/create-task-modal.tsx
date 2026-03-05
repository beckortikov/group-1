"use client"

import type React from "react"

import { useRef, useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { useTaskStore } from "@/lib/store"
import { createTask, addComment, uploadAttachment, sendTaskNotification } from "@/lib/api-client"
import { useToast } from "@/components/ui/use-toast"
import { Loader2, Users, Paperclip, FileText, ImageIcon, File } from "lucide-react"
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem } from "@/components/ui/command"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { cn } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"

function formatFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function FileIcon({ fileType }: { fileType: string }) {
  if (fileType.startsWith("image/")) return <ImageIcon className="w-3.5 h-3.5 text-blue-500" />
  if (fileType === "application/pdf") return <FileText className="w-3.5 h-3.5 text-red-500" />
  return <File className="w-3.5 h-3.5 text-gray-500" />
}

interface CreateTaskModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export default function CreateTaskModal({ open, onOpenChange }: CreateTaskModalProps) {
  const [title, setTitle] = useState("")
  const [description, setDescription] = useState("")
  const [priority, setPriority] = useState("medium")
  const [deadline, setDeadline] = useState("")
  const [selectedUsers, setSelectedUsers] = useState<number[]>([])
  const [assignToAll, setAssignToAll] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [commandOpen, setCommandOpen] = useState(false)
  const [pendingFiles, setPendingFiles] = useState<File[]>([])
  const fileInputRef = useRef<HTMLInputElement>(null)

  const { addTask, user, teamMembers, allUsers, isAdmin } = useTaskStore()
  const { toast } = useToast()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    // Предотвращаем повторную отправку формы
    if (isSubmitting) {
      return
    }

    if (!title.trim() || !deadline) {
      toast({
        title: "Ошибка валидации",
        description: "Заполните все обязательные поля",
        variant: "destructive",
      })
      return
    }

    if (isAdmin && !assignToAll && selectedUsers.length === 0) {
      toast({
        title: "Ошибка валидации",
        description: "Выберите хотя бы одного исполнителя",
        variant: "destructive",
      })
      return
    }

    try {
      setIsSubmitting(true)

      if (isAdmin && assignToAll) {
        // Создаем задачу для всех пользователей
        const allUserIds = allUsers.map((u) => u.id)
        const createdTasks = []

        for (const userId of allUserIds) {
          const newTaskData = {
            title: title.trim(),
            description: description.trim(),
            assignee_id: userId,
            creator_id: user?.id || 1,
            status: "planned",
            priority: priority as "medium" | "high" | "urgent",
            deadline,
          }

          try {
            const createdTask = await createTask(newTaskData)
            createdTasks.push(createdTask)
            addTask(createdTask)
          } catch (error: any) {
            if (error.message === "DUPLICATE_TASK") {
              console.warn(`Skipping duplicate task for user ${userId}`)
              continue
            }
            throw error
          }
        }

        toast({
          title: "Задачи созданы",
          description: `Задача назначена участникам (${createdTasks.length} из ${allUserIds.length} человек)`,
        })

        // Upload files as a comment for every created task
        if (pendingFiles.length > 0 && user) {
          for (const createdTask of createdTasks) {
            try {
              const comment = await addComment(createdTask.id, user.id, "(вложение)")
              for (const file of pendingFiles) {
                try { await uploadAttachment(comment.id, file) } catch { /* ignore individual failures */ }
              }
            } catch { /* ignore */ }
          }
        }

        // Отправляем Telegram-уведомления всем
        try {
          const usersRes = await fetch("/api/users")
          const { users: allUsersData } = await usersRes.json()
          const chatIds = (allUsersData || []).map((u: any) => u.tg_chat_id).filter(Boolean)
          if (chatIds.length > 0) {
            await sendTaskNotification(chatIds, title.trim(), user?.username || "", deadline)
          }
        } catch { /* non-critical */ }
      } else {
        // Создаем задачу для выбранных пользователей
        const usersToAssign = isAdmin ? selectedUsers : [user?.id]

        if (!usersToAssign.length) {
          throw new Error("Не удалось определить исполнителей")
        }

        const createdTasks = []
        for (const userId of usersToAssign) {
          const newTaskData = {
            title: title.trim(),
            description: description.trim(),
            assignee_id: userId,
            creator_id: user?.id || 1,
            status: "planned",
            priority: priority as "medium" | "high" | "urgent",
            deadline,
          }

          try {
            const createdTask = await createTask(newTaskData)
            createdTasks.push(createdTask)
            addTask(createdTask)
          } catch (error: any) {
            if (error.message === "DUPLICATE_TASK") {
              console.warn(`Skipping duplicate task for user ${userId}`)
              continue
            }
            throw error
          }
        }

        toast({
          title: "Задачи созданы",
          description: `Задачи успешно созданы для ${createdTasks.length} из ${usersToAssign.length} исполнителей`,
        })

        // Upload files as a comment for every created task
        if (pendingFiles.length > 0 && user) {
          for (const createdTask of createdTasks) {
            try {
              const comment = await addComment(createdTask.id, user.id, "(вложение)")
              for (const file of pendingFiles) {
                try { await uploadAttachment(comment.id, file) } catch { /* ignore individual failures */ }
              }
            } catch { /* ignore */ }
          }
        }

        // Отправляем Telegram-уведомления выбранным исполнителям
        try {
          const usersRes = await fetch("/api/users")
          const { users: allUsersData } = await usersRes.json()
          const chatIds = (allUsersData || [])
            .filter((u: any) => usersToAssign.includes(u.id) && u.tg_chat_id)
            .map((u: any) => u.tg_chat_id)
          if (chatIds.length > 0) {
            await sendTaskNotification(chatIds, title.trim(), user?.username || "", deadline)
          }
        } catch { /* non-critical */ }
      }

      // Сбрасываем форму
      setTitle("")
      setDescription("")
      setPriority("medium")
      setDeadline("")
      setSelectedUsers([])
      setAssignToAll(false)
      setPendingFiles([])

      onOpenChange(false)
    } catch (error: any) {
      console.error("Failed to create task:", error)

      // Проверяем, является ли ошибка связанной с несуществующим пользователем
      if (error.message?.includes("not found") || error.message?.includes("does not exist")) {
        toast({
          title: "Ошибка пользователя",
          description: "Ваш профиль устарел. Пожалуйста, войдите в систему заново.",
          variant: "destructive",
        })

        // Очищаем некорректные данные пользователя и перенаправляем на авторизацию
        setTimeout(() => {
          const { logout } = useTaskStore.getState()
          logout()
          window.location.href = "/"
        }, 2000)
      } else {
        toast({
          title: "Ошибка",
          description: "Не удалось создать задачу",
          variant: "destructive",
        })
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-full max-w-md bg-white border border-gray-200 shadow-xl flex flex-col max-h-[90dvh] p-0">
        <DialogHeader className="border-b border-gray-100 px-4 pt-4 pb-3 flex-shrink-0">
          <DialogTitle className="text-lg font-bold text-gray-900">Создать новую задачу</DialogTitle>
        </DialogHeader>

        <div className="overflow-y-auto flex-1 px-4">
          <form onSubmit={handleSubmit} className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="title" className="text-sm font-semibold text-gray-900">
                Название задачи *
              </Label>
              <Input
                id="title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Введите название задачи"
                required
                disabled={isSubmitting}
                className="bg-white border-gray-300 text-gray-900 placeholder-gray-500 focus:border-blue-500 focus:ring-blue-500"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description" className="text-sm font-semibold text-gray-900">
                Описание
              </Label>
              <Textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Опишите задачу подробнее"
                rows={3}
                disabled={isSubmitting}
                className="bg-white border-gray-300 text-gray-900 placeholder-gray-500 focus:border-blue-500 focus:ring-blue-500"
              />
            </div>

            <div className="space-y-2">
              <Label className="text-sm font-semibold text-gray-900">Приоритет</Label>
              <Select value={priority} onValueChange={setPriority} disabled={isSubmitting}>
                <SelectTrigger className="bg-white border-gray-300 text-gray-900 focus:border-blue-500 focus:ring-blue-500">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-white border border-gray-200 shadow-lg">
                  <SelectItem value="medium" className="text-gray-900 hover:bg-gray-100">
                    Средний
                  </SelectItem>
                  <SelectItem value="high" className="text-gray-900 hover:bg-gray-100">
                    Высокий
                  </SelectItem>
                  <SelectItem value="urgent" className="text-gray-900 hover:bg-gray-100">
                    Срочный
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Назначение задачи (только для админа) */}
            {isAdmin && (
              <div className="space-y-3">
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="assign-to-all"
                    checked={assignToAll}
                    onCheckedChange={(checked) => {
                      setAssignToAll(checked === true)
                      if (checked) {
                        setSelectedUsers([])
                      }
                    }}
                    disabled={isSubmitting}
                  />
                  <Label htmlFor="assign-to-all" className="text-sm font-semibold text-gray-900 flex items-center gap-2">
                    <Users className="w-4 h-4" />
                    Назначить всем участникам
                  </Label>
                </div>

                {!assignToAll && (
                  <div className="space-y-2">
                    <Label className="text-sm font-semibold text-gray-900">Исполнители</Label>
                    <Popover open={commandOpen} onOpenChange={setCommandOpen}>
                      <PopoverTrigger asChild>
                        <Button
                          variant="outline"
                          role="combobox"
                          aria-expanded={commandOpen}
                          className="w-full justify-between bg-white border-gray-300 text-gray-900"
                        >
                          {selectedUsers.length > 0 ? (
                            <span className="text-sm">Выбрано: {selectedUsers.length}</span>
                          ) : (
                            <span className="text-sm text-gray-500">Выберите исполнителей...</span>
                          )}
                          <Users className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-full p-0">
                        <Command>
                          <CommandInput placeholder="Поиск исполнителя..." className="h-9" />
                          <CommandEmpty>Исполнители не найдены</CommandEmpty>
                          <CommandGroup>
                            <ScrollArea className="h-48">
                              <CommandItem
                                value={String(user?.id)}
                                onSelect={() => {
                                  const userId = user?.id
                                  if (userId) {
                                    setSelectedUsers((prev) =>
                                      prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId]
                                    )
                                  }
                                }}
                              >
                                <Checkbox
                                  checked={user?.id ? selectedUsers.includes(user.id) : false}
                                  className="mr-2"
                                />
                                Я ({user?.username})
                              </CommandItem>
                              {teamMembers.map((member) => (
                                <CommandItem
                                  key={member.id}
                                  value={String(member.id)}
                                  onSelect={() => {
                                    setSelectedUsers((prev) =>
                                      prev.includes(member.id)
                                        ? prev.filter((id) => id !== member.id)
                                        : [...prev, member.id]
                                    )
                                  }}
                                >
                                  <Checkbox checked={selectedUsers.includes(member.id)} className="mr-2" />
                                  {member.username}
                                </CommandItem>
                              ))}
                            </ScrollArea>
                          </CommandGroup>
                        </Command>
                      </PopoverContent>
                    </Popover>

                    {selectedUsers.length > 0 && (
                      <div className="flex flex-wrap gap-2 mt-2">
                        {selectedUsers.map((userId) => {
                          const selectedUser = [...(user ? [user] : []), ...teamMembers].find((u) => u.id === userId)
                          return (
                            selectedUser && (
                              <Badge
                                key={userId}
                                variant="secondary"
                                className="px-2 py-1 text-xs flex items-center gap-1"
                              >
                                {selectedUser.username}
                                <button
                                  type="button"
                                  onClick={() => setSelectedUsers((prev) => prev.filter((id) => id !== userId))}
                                  className="ml-1 hover:text-red-500"
                                >
                                  ×
                                </button>
                              </Badge>
                            )
                          )
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="deadline" className="text-sm font-semibold text-gray-900">
                Дедлайн *
              </Label>
              <Input
                id="deadline"
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                required
                disabled={isSubmitting}
                className="bg-white border-gray-300 text-gray-900 focus:border-blue-500 focus:ring-blue-500"
              />
            </div>

            {/* File attachments */}
            <div className="space-y-2">
              <Label className="text-sm font-semibold text-gray-900">Прикрепить файлы</Label>
              <div
                className="border-2 border-dashed border-gray-200 rounded-lg p-3 cursor-pointer hover:border-blue-400 hover:bg-blue-50/30 transition-colors"
                onClick={() => fileInputRef.current?.click()}
              >
                <div className="flex items-center gap-2 text-gray-500">
                  <Paperclip className="w-4 h-4" />
                  <span className="text-sm">
                    {pendingFiles.length === 0 ? "Нажмите чтобы выбрать файлы" : `Выбрано файлов: ${pendingFiles.length}`}
                  </span>
                </div>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                className="hidden"
                accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.txt,.zip,.rar"
                onChange={(e) => {
                  const files = Array.from(e.target.files || [])
                  const valid = files.filter((f) => f.size <= 5 * 1024 * 1024)
                  const oversized = files.filter((f) => f.size > 5 * 1024 * 1024)
                  if (oversized.length > 0) {
                    toast({ title: "Файл слишком большой", description: "Макс. размер — 5 МБ", variant: "destructive" })
                  }
                  setPendingFiles((prev) => [...prev, ...valid])
                  if (fileInputRef.current) fileInputRef.current.value = ""
                }}
              />
              {pendingFiles.length > 0 && (
                <div className="flex flex-col gap-1">
                  {pendingFiles.map((file, i) => (
                    <div key={i} className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-lg px-3 py-1.5 text-sm">
                      <FileIcon fileType={file.type} />
                      <span className="flex-1 text-gray-700 truncate" title={file.name}>{file.name}</span>
                      <span className="text-gray-400 text-xs">{formatFileSize(file.size)}</span>
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); setPendingFiles((prev) => prev.filter((_, j) => j !== i)) }}
                        className="text-gray-400 hover:text-red-500 ml-1"
                      >×</button>
                    </div>
                  ))}
                </div>
              )}
            </div>

          </form>
        </div>

        {/* Sticky footer buttons */}
        <div className="border-t border-gray-100 px-4 py-3 flex gap-3 flex-shrink-0 bg-white">
          <Button
            type="button"
            onClick={handleSubmit}
            className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-semibold"
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Создание...
              </>
            ) : assignToAll ? (
              "Создать для всех"
            ) : (
              "Создать задачу"
            )}
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isSubmitting}
            className="bg-white border-gray-300 text-gray-700 hover:bg-gray-50"
          >
            Отмена
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
