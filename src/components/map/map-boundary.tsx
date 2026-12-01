"use client";

import { Component, Fragment, type ReactNode } from "react";

type Props = { children: ReactNode; fallback?: ReactNode };
type State = { failed: boolean; generation: number };

const MAX_RETRIES = 3;

/**
 * يحمي الخرائط من خلل معروف مع Next.js 16:
 * عند الرجوع لصفحة محفوظة (React Activity)، يكون react-leaflet قد حذف الخريطة عند الإخفاء
 * ثم يحاول إضافة الطبقات إليها من جديد، فيتوقف بخطأ appendChild وتظهر صفحة «تعذّر عرض الصفحة».
 * هنا نلتقط الخطأ ونعيد بناء الخريطة من الصفر بمفتاح جديد بدل إسقاط الصفحة كلها.
 */
export class MapBoundary extends Component<Props, State> {
  state: State = { failed: false, generation: 0 };
  private retries = 0;
  private resetTimer: ReturnType<typeof setTimeout> | undefined;

  static getDerivedStateFromError(): Partial<State> {
    return { failed: true };
  }

  componentDidCatch() {
    if (this.retries >= MAX_RETRIES) return;
    this.retries += 1;
    // إعادة البناء بعد انتهاء الدورة الحالية
    setTimeout(() => this.setState((s) => ({ failed: false, generation: s.generation + 1 })), 0);
    // بعد فترة استقرار نسمح بمحاولات جديدة لاحقاً
    clearTimeout(this.resetTimer);
    this.resetTimer = setTimeout(() => {
      this.retries = 0;
    }, 10_000);
  }

  componentWillUnmount() {
    clearTimeout(this.resetTimer);
  }

  render() {
    if (this.state.failed) return this.props.fallback ?? <div className="size-full bg-muted" aria-hidden />;
    return <Fragment key={this.state.generation}>{this.props.children}</Fragment>;
  }
}
