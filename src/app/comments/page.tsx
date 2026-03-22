"use client";

import { useCallback, useEffect, useState } from "react";
import { Plus, Pencil, Trash2, Filter, MessageSquare, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  MODE,
  MODE_LABELS,
  LEVEL,
  LEVEL_LABELS,
  CATEGORY,
  CATEGORY_LABELS,
  TIME_POINT,
  TIME_POINT_LABELS,
  SUBJECTS,
  REGULAR_CATEGORIES,
  PERIODIC_COMPETENCY_CATEGORIES,
} from "@/lib/constants";

const ALL = "__ALL__";
const CONTENT_MAX_LENGTH = 250;

interface Comment {
  id: number;
  mode: string;
  subject: string;
  level: string;
  category: string | null;
  timePoint: string | null;
  content: string;
}

interface FormData {
  mode: string;
  subject: string;
  level: string;
  category: string;
  timePoint: string;
  content: string;
}

const emptyForm: FormData = {
  mode: "",
  subject: "",
  level: "",
  category: "",
  timePoint: "",
  content: "",
};

function showCategory(mode: string) {
  return mode === MODE.REGULAR || mode === MODE.PERIODIC_COMPETENCY;
}

function showTimePoint(mode: string) {
  return mode === MODE.PERIODIC_SUBJECT || mode === MODE.PERIODIC_COMPETENCY;
}

function getCategoriesForMode(mode: string) {
  if (mode === MODE.REGULAR) return [...REGULAR_CATEGORIES];
  if (mode === MODE.PERIODIC_COMPETENCY) return [...PERIODIC_COMPETENCY_CATEGORIES];
  return [];
}

function levelBadge(level: string) {
  const label = LEVEL_LABELS[level] ?? level;
  switch (level) {
    case LEVEL.GOOD:
      return <Badge className="bg-emerald-600 hover:bg-emerald-700">{label}</Badge>;
    case LEVEL.COMPLETED:
      return <Badge className="bg-yellow-600 hover:bg-yellow-700">{label}</Badge>;
    case LEVEL.NOT_COMPLETED:
      return <Badge className="bg-red-600 hover:bg-red-700">{label}</Badge>;
    default:
      return <Badge variant="secondary">{label}</Badge>;
  }
}

function truncate(text: string, max = 80) {
  return text.length > max ? text.slice(0, max) + "…" : text;
}

export default function CommentsPage() {
  const [comments, setComments] = useState<Comment[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const limit = 50;

  const [filterMode, setFilterMode] = useState(ALL);
  const [filterSubject, setFilterSubject] = useState(ALL);
  const [filterLevel, setFilterLevel] = useState(ALL);
  const [filterCategory, setFilterCategory] = useState(ALL);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<FormData>(emptyForm);
  const [contentList, setContentList] = useState<string[]>([""]);
  const [submitting, setSubmitting] = useState(false);

  const showFilterCategory =
    filterMode === ALL ||
    filterMode === MODE.REGULAR ||
    filterMode === MODE.PERIODIC_COMPETENCY;

  const fetchComments = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (filterMode !== ALL) params.set("mode", filterMode);
    if (filterSubject !== ALL) params.set("subject", filterSubject);
    if (filterLevel !== ALL) params.set("level", filterLevel);
    if (filterCategory !== ALL) params.set("category", filterCategory);
    params.set("page", String(page));
    params.set("limit", String(limit));

    try {
      const res = await fetch(`/api/comments?${params}`);
      const json = await res.json();
      setComments(json.data);
      setTotal(json.total);
    } finally {
      setLoading(false);
    }
  }, [filterMode, filterSubject, filterLevel, filterCategory, page]);

  useEffect(() => {
    fetchComments();
  }, [fetchComments]);

  useEffect(() => {
    setPage(1);
  }, [filterMode, filterSubject, filterLevel, filterCategory]);

  function openCreate() {
    setEditingId(null);
    setForm(emptyForm);
    setContentList([""]);
    setDialogOpen(true);
  }

  function openEdit(comment: Comment) {
    setEditingId(comment.id);
    setForm({
      mode: comment.mode,
      subject: comment.subject,
      level: comment.level,
      category: comment.category ?? "",
      timePoint: comment.timePoint ?? "",
      content: comment.content,
    });
    setDialogOpen(true);
  }

  async function handleDelete(id: number) {
    if (!confirm("Bạn có chắc muốn xoá nhận xét này?")) return;
    await fetch(`/api/comments/${id}`, { method: "DELETE" });
    toast.success("Đã xóa nhận xét!");
    fetchComments();
  }

  async function handleSubmit() {
    if (!form.mode || !form.subject || !form.level) return;

    setSubmitting(true);
    try {
      if (editingId) {
        // Edit mode: single content
        if (!form.content.trim()) return;
        const payload = {
          mode: form.mode,
          subject: form.subject,
          level: form.level,
          category: showCategory(form.mode) ? form.category || undefined : undefined,
          timePoint: showTimePoint(form.mode) ? form.timePoint || undefined : undefined,
          content: form.content.trim(),
        };
        await fetch(`/api/comments/${editingId}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        toast.success("Đã cập nhật nhận xét!");
        setDialogOpen(false);
      } else {
        // Create mode: bulk contents
        const validContents = contentList.map((c) => c.trim()).filter(Boolean);
        if (validContents.length === 0) return;
        const payload = {
          mode: form.mode,
          subject: form.subject,
          level: form.level,
          category: showCategory(form.mode) ? form.category || undefined : undefined,
          timePoint: showTimePoint(form.mode) ? form.timePoint || undefined : undefined,
          contents: validContents,
        };
        const res = await fetch("/api/comments", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (!res.ok) {
          const data = await res.json();
          throw new Error(data.error || "Có lỗi xảy ra");
        }
        toast.success(`Đã thêm ${validContents.length} nhận xét thành công!`);
        setContentList([""]);
        // Dialog stays open for continued entry
      }
      fetchComments();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Có lỗi xảy ra khi lưu");
    } finally {
      setSubmitting(false);
    }
  }

  function updateForm(field: keyof FormData, value: string) {
    setForm((prev) => {
      const next = { ...prev, [field]: value };
      if (field === "mode") {
        if (!showCategory(value)) next.category = "";
        if (!showTimePoint(value)) next.timePoint = "";
      }
      return next;
    });
  }

  const totalPages = Math.ceil(total / limit);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <MessageSquare className="h-6 w-6 text-primary" />
          <h1 className="text-2xl font-bold">Ngân hàng nhận xét</h1>
        </div>
        <Button onClick={openCreate}>
          <Plus className="mr-2 h-4 w-4" />
          Thêm nhận xét
        </Button>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Filter className="h-4 w-4" />
            Bộ lọc
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-1.5">
              <Label>Chế độ</Label>
              <Select value={filterMode} onValueChange={setFilterMode}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL}>Tất cả</SelectItem>
                  {Object.entries(MODE_LABELS).map(([key, label]) => (
                    <SelectItem key={key} value={key}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Môn học</Label>
              <Select value={filterSubject} onValueChange={setFilterSubject}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL}>Tất cả</SelectItem>
                  {SUBJECTS.map((s) => (
                    <SelectItem key={s} value={s}>
                      {s}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Mức đánh giá</Label>
              <Select value={filterLevel} onValueChange={setFilterLevel}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL}>Tất cả</SelectItem>
                  {Object.entries(LEVEL_LABELS).map(([key, label]) => (
                    <SelectItem key={key} value={key}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {showFilterCategory && (
              <div className="space-y-1.5">
                <Label>Danh mục</Label>
                <Select value={filterCategory} onValueChange={setFilterCategory}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={ALL}>Tất cả</SelectItem>
                    {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
                      <SelectItem key={key} value={key}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Data table */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[180px]">Chế độ</TableHead>
                <TableHead className="w-[140px]">Môn học</TableHead>
                <TableHead className="w-[130px]">Mức đánh giá</TableHead>
                <TableHead className="w-[130px]">Danh mục</TableHead>
                <TableHead>Nội dung</TableHead>
                <TableHead className="w-[100px] text-right">Thao tác</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                    Đang tải...
                  </TableCell>
                </TableRow>
              ) : comments.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                    Không có nhận xét nào
                  </TableCell>
                </TableRow>
              ) : (
                comments.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell className="text-sm">
                      {MODE_LABELS[c.mode] ?? c.mode}
                    </TableCell>
                    <TableCell className="text-sm">{c.subject}</TableCell>
                    <TableCell>{levelBadge(c.level)}</TableCell>
                    <TableCell className="text-sm">
                      {c.category ? (CATEGORY_LABELS[c.category] ?? c.category) : "—"}
                    </TableCell>
                    <TableCell className="text-sm" title={c.content}>
                      {truncate(c.content)}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => openEdit(c)}
                          title="Sửa"
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDelete(c.id)}
                          title="Xoá"
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>

        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t px-4 py-3">
            <span className="text-sm text-muted-foreground">
              Tổng: {total} nhận xét
            </span>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                Trước
              </Button>
              <span className="text-sm">
                Trang {page} / {totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Sau
              </Button>
            </div>
          </div>
        )}
      </Card>

      {/* Add/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingId ? "Sửa nhận xét" : "Thêm nhận xét mới"}
            </DialogTitle>
            <DialogDescription>
              {editingId
                ? "Chỉnh sửa thông tin nhận xét trong ngân hàng."
                : "Thêm nhận xét mới vào ngân hàng. Có thể nhập nhiều nội dung cùng lúc."}
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-2">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>
                  Chế độ <span className="text-destructive">*</span>
                </Label>
                <Select
                  value={form.mode}
                  onValueChange={(v) => updateForm("mode", v)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Chọn chế độ" />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(MODE_LABELS).map(([key, label]) => (
                      <SelectItem key={key} value={key}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label>
                  Môn học <span className="text-destructive">*</span>
                </Label>
                <Select
                  value={form.subject}
                  onValueChange={(v) => updateForm("subject", v)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Chọn môn học" />
                  </SelectTrigger>
                  <SelectContent>
                    {SUBJECTS.map((s) => (
                      <SelectItem key={s} value={s}>
                        {s}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>
                  Mức đánh giá <span className="text-destructive">*</span>
                </Label>
                <Select
                  value={form.level}
                  onValueChange={(v) => updateForm("level", v)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Chọn mức" />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(LEVEL_LABELS).map(([key, label]) => (
                      <SelectItem key={key} value={key}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {form.mode && showCategory(form.mode) && (
                <div className="space-y-1.5">
                  <Label>
                    Danh mục <span className="text-destructive">*</span>
                  </Label>
                  <Select
                    value={form.category}
                    onValueChange={(v) => updateForm("category", v)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Chọn danh mục" />
                    </SelectTrigger>
                    <SelectContent>
                      {getCategoriesForMode(form.mode).map((key) => (
                        <SelectItem key={key} value={key}>
                          {CATEGORY_LABELS[key]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>

            {form.mode && showTimePoint(form.mode) && (
              <div className="space-y-1.5">
                <Label>
                  Thời điểm <span className="text-destructive">*</span>
                </Label>
                <Select
                  value={form.timePoint}
                  onValueChange={(v) => updateForm("timePoint", v)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Chọn thời điểm" />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(TIME_POINT_LABELS).map(([key, label]) => (
                      <SelectItem key={key} value={key}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {editingId ? (
              /* Edit mode: single textarea */
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label>
                    Nội dung <span className="text-destructive">*</span>
                  </Label>
                  <span
                    className={`text-xs ${
                      form.content.length > CONTENT_MAX_LENGTH
                        ? "text-destructive"
                        : "text-muted-foreground"
                    }`}
                  >
                    {form.content.length}/{CONTENT_MAX_LENGTH}
                  </span>
                </div>
                <Textarea
                  value={form.content}
                  onChange={(e) => updateForm("content", e.target.value)}
                  placeholder="Nhập nội dung nhận xét..."
                  rows={4}
                  maxLength={CONTENT_MAX_LENGTH}
                />
              </div>
            ) : (
              /* Create mode: multi-entry textareas */
              <div className="space-y-3">
                <Label>
                  Nội dung <span className="text-destructive">*</span>
                </Label>
                {contentList.map((content, index) => (
                  <div key={index} className="space-y-1">
                    <div className="flex items-start gap-2">
                      <div className="flex-1 space-y-1">
                        <Textarea
                          value={content}
                          onChange={(e) => {
                            const next = [...contentList];
                            next[index] = e.target.value;
                            setContentList(next);
                          }}
                          placeholder={`Nhập nội dung nhận xét ${index + 1}...`}
                          rows={3}
                          maxLength={CONTENT_MAX_LENGTH}
                        />
                        <p
                          className={`text-right text-xs ${
                            content.length > CONTENT_MAX_LENGTH
                              ? "text-destructive"
                              : "text-muted-foreground"
                          }`}
                        >
                          {content.length}/{CONTENT_MAX_LENGTH}
                        </p>
                      </div>
                      {contentList.length > 1 && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="mt-1 shrink-0 text-muted-foreground hover:text-destructive"
                          onClick={() => {
                            setContentList((prev) => prev.filter((_, i) => i !== index));
                          }}
                          title="Xóa mục này"
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="w-full"
                  onClick={() => setContentList((prev) => [...prev, ""])}
                >
                  <Plus className="mr-1 h-4 w-4" />
                  Thêm nhận xét khác
                </Button>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              {editingId ? "Huỷ" : "Đóng"}
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={
                submitting ||
                !form.mode ||
                !form.subject ||
                !form.level ||
                (editingId
                  ? !form.content.trim()
                  : contentList.every((c) => !c.trim()))
              }
            >
              {submitting
                ? "Đang lưu..."
                : editingId
                  ? "Cập nhật"
                  : `Thêm ${contentList.filter((c) => c.trim()).length || ""} nhận xét`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
