"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Plus,
  Pencil,
  Trash2,
  Users,
  Download,
  Upload,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table";

interface Student {
  id: number;
  stt: number;
  moeId: string;
  fullName: string;
  dob: string;
}

const emptyForm = { stt: "", moeId: "", fullName: "", dob: "" };

export default function StudentsPage() {
  const [students, setStudents] = useState<Student[]>([]);
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formData, setFormData] = useState(emptyForm);
  const [loading, setLoading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [message, setMessage] = useState<string>("");

  const fetchStudents = useCallback(async () => {
    const res = await fetch("/api/students");
    if (!res.ok) {
      setStudents([]);
      setMessage("Không thể tải danh sách học sinh. Vui lòng kiểm tra lại.");
      return;
    }
    const data = await res.json();
    setStudents(data);
  }, []);

  useEffect(() => {
    fetchStudents();
  }, [fetchStudents]);

  function openAdd() {
    setEditingId(null);
    setFormData(emptyForm);
    setOpen(true);
  }

  function openEdit(student: Student) {
    setEditingId(student.id);
    setFormData({
      stt: String(student.stt),
      moeId: student.moeId,
      fullName: student.fullName,
      dob: student.dob,
    });
    setOpen(true);
  }

  async function handleSubmit() {
    setLoading(true);
    try {
      if (editingId) {
        await fetch(`/api/students/${editingId}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            stt: Number(formData.stt),
            moeId: formData.moeId,
            fullName: formData.fullName,
            dob: formData.dob,
          }),
        });
      } else {
        await fetch("/api/students", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            stt: Number(formData.stt),
            moeId: formData.moeId,
            fullName: formData.fullName,
            dob: formData.dob,
          }),
        });
      }
      setOpen(false);
      await fetchStudents();
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(id: number) {
    if (!confirm("Bạn có chắc chắn muốn xóa học sinh này?")) return;
    await fetch(`/api/students/${id}`, { method: "DELETE" });
    await fetchStudents();
  }

  async function handleDownloadTemplate() {
    const res = await fetch("/api/students/template");
    if (!res.ok) {
      setMessage("Không thể tải file mẫu.");
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "mau_nhap_hoc_sinh.xlsx";
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleImportStudents(file: File) {
    setImporting(true);
    setMessage("");
    try {
      const formDataImport = new FormData();
      formDataImport.append("file", file);

      const res = await fetch("/api/students/import", {
        method: "POST",
        body: formDataImport,
      });

      const result = await res.json();
      if (!res.ok) {
        const details = Array.isArray(result.details)
          ? ` ${result.details.join(" | ")}`
          : "";
        setMessage((result.error ?? "Nhập file thất bại.") + details);
        return;
      }

      setMessage(`Nhập thành công ${result.imported} học sinh.`);
      await fetchStudents();
    } catch {
      setMessage("Không thể nhập file Excel.");
    } finally {
      setImporting(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl p-6">
      <div className="mb-6 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Users className="h-6 w-6 text-primary" />
          <h1 className="text-2xl font-bold">Quản lý học sinh</h1>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={handleDownloadTemplate}>
            <Download className="mr-1 h-4 w-4" />
            Tải mẫu Excel
          </Button>
          <label className="inline-flex cursor-pointer items-center">
            <input
              type="file"
              accept=".xlsx"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleImportStudents(file);
                e.currentTarget.value = "";
              }}
              disabled={importing}
            />
            <span className="inline-flex h-9 items-center justify-center rounded-md border border-input bg-background px-4 text-sm font-medium shadow-sm transition-colors hover:bg-accent hover:text-accent-foreground">
              {importing ? (
                <>
                  <Loader2 className="mr-1 h-4 w-4 animate-spin" />
                  Đang nhập...
                </>
              ) : (
                <>
                  <Upload className="mr-1 h-4 w-4" />
                  Nhập từ Excel
                </>
              )}
            </span>
          </label>
          <Button onClick={openAdd}>
            <Plus className="mr-1 h-4 w-4" />
            Thêm học sinh
          </Button>
        </div>
      </div>

      {message ? (
        <div className="mb-4 rounded-md border bg-muted/40 px-3 py-2 text-sm">
          {message}
        </div>
      ) : null}

      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-16 text-center">STT</TableHead>
              <TableHead>Mã định danh</TableHead>
              <TableHead>Họ và tên</TableHead>
              <TableHead>Ngày sinh</TableHead>
              <TableHead className="w-28 text-center">Thao tác</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {students.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="py-8 text-center text-muted-foreground">
                  Chưa có dữ liệu học sinh
                </TableCell>
              </TableRow>
            ) : (
              students.map((s) => (
                <TableRow key={s.id}>
                  <TableCell className="text-center">{s.stt}</TableCell>
                  <TableCell>{s.moeId}</TableCell>
                  <TableCell>{s.fullName}</TableCell>
                  <TableCell>{s.dob}</TableCell>
                  <TableCell className="text-center">
                    <div className="flex items-center justify-center gap-1">
                      <Button variant="ghost" size="icon" onClick={() => openEdit(s)}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-destructive hover:text-destructive"
                        onClick={() => handleDelete(s.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingId ? "Chỉnh sửa học sinh" : "Thêm học sinh mới"}
            </DialogTitle>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="stt" className="text-right">STT</Label>
              <Input
                id="stt"
                type="number"
                className="col-span-3"
                value={formData.stt}
                onChange={(e) => setFormData({ ...formData, stt: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="moeId" className="text-right">Mã định danh</Label>
              <Input
                id="moeId"
                className="col-span-3"
                value={formData.moeId}
                onChange={(e) => setFormData({ ...formData, moeId: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="fullName" className="text-right">Họ và tên</Label>
              <Input
                id="fullName"
                className="col-span-3"
                value={formData.fullName}
                onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="dob" className="text-right">Ngày sinh</Label>
              <Input
                id="dob"
                className="col-span-3"
                placeholder="dd/mm/yyyy"
                value={formData.dob}
                onChange={(e) => setFormData({ ...formData, dob: e.target.value })}
              />
            </div>
          </div>

          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">Hủy</Button>
            </DialogClose>
            <Button onClick={handleSubmit} disabled={loading}>
              {loading ? "Đang lưu..." : "Lưu"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
