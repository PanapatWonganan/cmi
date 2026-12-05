"use client"

import { Component, type ReactNode } from "react"

interface Props {
  name: string
  children: ReactNode
}

/** Keeps one broken block from taking down the gallery; shows its error instead. */
export class BlockBoundary extends Component<Props, { error: Error | null }> {
  state = { error: null as Error | null }

  static getDerivedStateFromError(error: Error) {
    return { error }
  }

  render() {
    if (!this.state.error) return this.props.children
    return (
      <div role="alert" data-block-error={this.props.name} className="rounded-md border border-destructive/40 bg-destructive/5 p-4 text-sm">
        <p className="font-medium text-destructive">{this.props.name} แสดงผลไม่ได้</p>
        <p className="mt-1 text-muted-foreground">{this.state.error.message}</p>
      </div>
    )
  }
}
