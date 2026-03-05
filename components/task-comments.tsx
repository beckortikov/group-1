"use client"

import { useEffect, useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { useToast } from "@/components/ui/use-toast"
import { useTaskStore } from "@/lib/store"
import {
    getComments,
    addComment,
    deleteComment,
    uploadAttachment,
    type ApiComment,
    type ApiAttachment,
} from "@/lib/api-client"
import {
    MessageCircle,
    Paperclip,
    Trash2,
    Download,
    FileText,
    ImageIcon,
    File,
    Send,
    Loader2,
} from "lucide-react"

interface TaskCommentsProps {
    taskId: number
}

function formatDate(dateStr: string) {
    try {
        return new Date(dateStr).toLocaleString("ru-RU", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
        })
    } catch {
        return dateStr
    }
}

function formatFileSize(bytes: number) {
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function FileIcon({ fileType }: { fileType: string }) {
    if (fileType.startsWith("image/")) return <ImageIcon className="w-4 h-4 text-blue-500" />
    if (fileType === "application/pdf") return <FileText className="w-4 h-4 text-red-500" />
    return <File className="w-4 h-4 text-gray-500" />
}

function AttachmentItem({ attachment }: { attachment: ApiAttachment }) {
    const handleDownload = () => {
        if (!attachment.file_data) return
        const link = document.createElement("a")
        link.href = attachment.file_data
        link.download = attachment.file_name
        link.click()
    }

    return (
        <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-sm group">
            <FileIcon fileType={attachment.file_type} />
            <span className="flex-1 text-gray-700 truncate max-w-[160px]" title={attachment.file_name}>
                {attachment.file_name}
            </span>
            <span className="text-gray-400 text-xs whitespace-nowrap">{formatFileSize(attachment.file_size)}</span>
            {attachment.file_data && (
                <button
                    onClick={handleDownload}
                    className="text-gray-400 hover:text-blue-600 transition-colors"
                    title="Скачать файл"
                >
                    <Download className="w-4 h-4" />
                </button>
            )}
        </div>
    )
}

export default function TaskComments({ taskId }: TaskCommentsProps) {
    const { user, isAdmin } = useTaskStore()
    const { toast } = useToast()

    const [comments, setComments] = useState<ApiComment[]>([])
    const [content, setContent] = useState("")
    const [pendingFiles, setPendingFiles] = useState<File[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [isSending, setIsSending] = useState(false)

    const fileInputRef = useRef<HTMLInputElement>(null)
    const bottomRef = useRef<HTMLDivElement>(null)

    useEffect(() => {
        if (!taskId) return
        setIsLoading(true)
        getComments(taskId)
            .then((data) => {
                // Only update if we got real data back (avoid wiping comments on temporary network error)
                if (data.length > 0) {
                    setComments(data)
                } else {
                    // Still update to empty if we got an empty response (no comments yet)
                    setComments((prev) => (prev.length === 0 ? [] : prev))
                }
            })
            .catch(() => {
                // Keep existing comments on network error
            })
            .finally(() => setIsLoading(false))
    }, [taskId])


    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: "smooth" })
    }, [comments])

    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = Array.from(e.target.files || [])
        const oversized = files.filter((f) => f.size > 5 * 1024 * 1024)
        if (oversized.length > 0) {
            toast({
                title: "Файл слишком большой",
                description: "Максимальный размер файла — 5 МБ",
                variant: "destructive",
            })
        }
        const valid = files.filter((f) => f.size <= 5 * 1024 * 1024)
        setPendingFiles((prev) => [...prev, ...valid])
        if (fileInputRef.current) fileInputRef.current.value = ""
    }

    const removePendingFile = (index: number) => {
        setPendingFiles((prev) => prev.filter((_, i) => i !== index))
    }

    const handleSubmit = async () => {
        if (!user || isSending) return
        if (!content.trim() && pendingFiles.length === 0) {
            toast({
                title: "Пустой комментарий",
                description: "Введите текст или прикрепите файл",
                variant: "destructive",
            })
            return
        }

        setIsSending(true)
        try {
            const commentText = content.trim() || "(вложение)"
            const newComment = await addComment(taskId, user.id, commentText)

            // Upload attachments one by one
            const uploadedAttachments: ApiAttachment[] = []
            for (const file of pendingFiles) {
                try {
                    const att = await uploadAttachment(newComment.id, file)
                    uploadedAttachments.push(att)
                } catch (err) {
                    console.error("Failed to upload file:", file.name, err)
                    toast({
                        title: `Не удалось загрузить файл`,
                        description: file.name,
                        variant: "destructive",
                    })
                }
            }

            setComments((prev) => [
                ...prev,
                { ...newComment, attachments: uploadedAttachments },
            ])
            setContent("")
            setPendingFiles([])
        } catch (error) {
            console.error("Failed to add comment:", error)
            toast({
                title: "Ошибка",
                description: "Не удалось добавить комментарий",
                variant: "destructive",
            })
        } finally {
            setIsSending(false)
        }
    }

    const handleDelete = async (commentId: number, authorUserId: number) => {
        if (user?.id !== authorUserId && !isAdmin) return
        try {
            await deleteComment(commentId)
            setComments((prev) => prev.filter((c) => c.id !== commentId))
        } catch {
            toast({ title: "Ошибка", description: "Не удалось удалить комментарий", variant: "destructive" })
        }
    }

    return (
        <div className="flex flex-col gap-4">
            {/* Comment list */}
            <div className="max-h-72 overflow-y-auto flex flex-col gap-3 pr-1">
                {isLoading ? (
                    <div className="flex items-center justify-center py-8 text-gray-400">
                        <Loader2 className="w-5 h-5 animate-spin mr-2" />
                        Загрузка комментариев...
                    </div>
                ) : comments.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-8 text-gray-400 gap-2">
                        <MessageCircle className="w-8 h-8 opacity-40" />
                        <span className="text-sm">Комментариев пока нет</span>
                    </div>
                ) : (
                    comments.map((comment) => (
                        <div key={comment.id} className="bg-gray-50 rounded-xl border border-gray-100 p-3 group">
                            <div className="flex items-start justify-between gap-2">
                                <div className="flex items-center gap-2 min-w-0">
                                    <div className="w-7 h-7 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
                                        <span className="text-xs font-bold text-blue-600">
                                            {(comment.author_name || "?")[0].toUpperCase()}
                                        </span>
                                    </div>
                                    <div className="min-w-0">
                                        <span className="text-xs font-semibold text-gray-700">{comment.author_name || "Неизвестно"}</span>
                                        <span className="text-xs text-gray-400 ml-2">{formatDate(comment.created_at)}</span>
                                    </div>
                                </div>
                                {(user?.id === comment.user_id || isAdmin) && (
                                    <button
                                        onClick={() => handleDelete(comment.id, comment.user_id)}
                                        className="text-gray-300 hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100 flex-shrink-0"
                                        title="Удалить комментарий"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                )}
                            </div>

                            {comment.content !== "(вложение)" && (
                                <p className="text-sm text-gray-700 mt-2 ml-9 whitespace-pre-wrap break-words">{comment.content}</p>
                            )}

                            {comment.attachments && comment.attachments.length > 0 && (
                                <div className="mt-2 ml-9 flex flex-col gap-1">
                                    {comment.attachments.map((att) => (
                                        <AttachmentItem key={att.id} attachment={att} />
                                    ))}
                                </div>
                            )}
                        </div>
                    ))
                )}
                <div ref={bottomRef} />
            </div>

            {/* Pending files preview */}
            {pendingFiles.length > 0 && (
                <div className="flex flex-wrap gap-2">
                    {pendingFiles.map((file, i) => (
                        <div
                            key={i}
                            className="flex items-center gap-2 bg-blue-50 border border-blue-200 rounded-lg px-3 py-1.5 text-sm"
                        >
                            <FileIcon fileType={file.type} />
                            <span className="text-gray-700 truncate max-w-[140px]" title={file.name}>
                                {file.name}
                            </span>
                            <span className="text-gray-400 text-xs">{formatFileSize(file.size)}</span>
                            <button
                                onClick={() => removePendingFile(i)}
                                className="text-gray-400 hover:text-red-500 transition-colors ml-1"
                            >
                                ×
                            </button>
                        </div>
                    ))}
                </div>
            )}

            {/* Input area */}
            <div className="border border-gray-200 rounded-xl overflow-hidden bg-white focus-within:border-blue-400 transition-colors">
                <Textarea
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    placeholder="Напишите комментарий..."
                    className="border-0 resize-none focus-visible:ring-0 text-sm min-h-[72px] bg-white text-gray-900 placeholder-gray-400"
                    disabled={isSending}
                    onKeyDown={(e) => {
                        if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
                            e.preventDefault()
                            handleSubmit()
                        }
                    }}
                />
                <div className="flex items-center justify-between px-3 pb-2 bg-white">
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            disabled={isSending}
                            className="flex items-center gap-1.5 text-xs text-gray-500 hover:text-blue-600 transition-colors disabled:opacity-50"
                            title="Прикрепить файл"
                        >
                            <Paperclip className="w-4 h-4" />
                            <span>Прикрепить файл</span>
                        </button>
                        <input
                            ref={fileInputRef}
                            type="file"
                            multiple
                            className="hidden"
                            onChange={handleFileSelect}
                            accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.txt,.zip,.rar"
                        />
                        <span className="text-xs text-gray-400 hidden sm:inline">Ctrl+Enter для отправки</span>
                    </div>
                    <Button
                        onClick={handleSubmit}
                        disabled={isSending || (!content.trim() && pendingFiles.length === 0)}
                        size="sm"
                        className="bg-blue-600 hover:bg-blue-700 text-white gap-1.5"
                    >
                        {isSending ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                            <Send className="w-4 h-4" />
                        )}
                        Отправить
                    </Button>
                </div>
            </div>
        </div>
    )
}
