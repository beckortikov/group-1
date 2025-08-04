const API_BASE = "/api"

export interface ApiTask {
  id: number
  title: string
  description: string
  assignee_id: number
  creator_id: number
  sprint_id: number
  status: string
  priority: string
  deadline: string
  created_at: string
  updated_at: string
  assignee_name?: string
  creator_name?: string
}

export interface ApiUser {
  id: number
  telegram_id: string
  username: string
  role: string
  created_at: string
}

export interface ApiSprint {
  id: number
  name: string
  description: string
  start_date: string
  end_date: string
  status: string
  created_by: number
  created_at: string
  creator_name?: string
}

// Auth API
export async function authenticateUser(telegramData: any): Promise<ApiUser> {
  const response = await fetch(`${API_BASE}/auth/telegram`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(telegramData),
  })

  if (!response.ok) throw new Error("Authentication failed")
  const data = await response.json()
  return data.user
}

// Tasks API
export async function getTasks(userId?: number, sprintId?: number): Promise<ApiTask[]> {
  const params = new URLSearchParams()
  if (userId) params.append("userId", userId.toString())
  if (sprintId) params.append("sprintId", sprintId.toString())

  const response = await fetch(`${API_BASE}/tasks?${params}`)
  if (!response.ok) throw new Error("Failed to fetch tasks")

  const data = await response.json()
  return data.tasks
}

export async function createTask(task: Partial<ApiTask>): Promise<ApiTask> {
  try {
    const response = await fetch(`${API_BASE}/tasks`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(task),
    })

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}))
      const errorMessage = errorData.details || errorData.error || "Failed to create task"
      throw new Error(errorMessage)
    }

    const data = await response.json()
    return data.task
  } catch (error) {
    console.error("Create task error:", error)
    throw error
  }
}

export async function updateTask(taskId: number, updates: Partial<ApiTask>): Promise<ApiTask> {
  const response = await fetch(`${API_BASE}/tasks/${taskId}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(updates),
  })

  if (!response.ok) throw new Error("Failed to update task")
  const data = await response.json()
  return data.task
}

export async function deleteTask(taskId: number): Promise<void> {
  const response = await fetch(`${API_BASE}/tasks/${taskId}`, {
    method: "DELETE",
  })

  if (!response.ok) throw new Error("Failed to delete task")
}

// Sprints API
export async function getSprints(): Promise<ApiSprint[]> {
  const response = await fetch(`${API_BASE}/sprints`)
  if (!response.ok) throw new Error("Failed to fetch sprints")

  const data = await response.json()
  return data.sprints
}

export async function createSprint(sprint: Partial<ApiSprint>): Promise<ApiSprint> {
  try {
    const response = await fetch(`${API_BASE}/sprints`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(sprint),
    })

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}))
      const errorMessage = errorData.details || errorData.error || "Failed to create sprint"
      throw new Error(errorMessage)
    }

    const data = await response.json()
    return data.sprint
  } catch (error) {
    console.error("Create sprint error:", error)
    throw error
  }
}

// Users API
export async function getUsers(): Promise<ApiUser[]> {
  const response = await fetch(`${API_BASE}/users`)
  if (!response.ok) throw new Error("Failed to fetch users")

  const data = await response.json()
  return data.users
}

// Initialize database
export async function initializeDatabase(): Promise<void> {
  const response = await fetch(`${API_BASE}/init-db`, {
    method: "POST",
  })

  if (!response.ok) throw new Error("Failed to initialize database")
}
