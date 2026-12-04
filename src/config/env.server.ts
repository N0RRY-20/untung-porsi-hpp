import '@tanstack/react-start/server-only'

function required(name: string): string {
  const value = process.env[name]

  if (!value) {
    throw new Error(`Environment variable ${name} is required`)
  }

  return value
}

export const env = {
  DATABASE_URL: required('DATABASE_URL'),
} as const
