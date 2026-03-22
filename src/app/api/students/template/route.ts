import { NextResponse } from "next/server";
import ExcelJS from "exceljs";

export async function GET() {
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet("HocSinh");

  worksheet.columns = [
    { header: "STT", key: "stt", width: 10 },
    { header: "Mã định danh", key: "moe_id", width: 22 },
    { header: "Họ tên", key: "full_name", width: 30 },
    { header: "Ngày sinh", key: "dob", width: 16 },
  ];

  const headerRow = worksheet.getRow(1);
  headerRow.font = { bold: true };
  headerRow.alignment = { horizontal: "center", vertical: "middle" };

  worksheet.addRow({
    stt: 1,
    moe_id: "1012345001",
    full_name: "Nguyễn Văn A",
    dob: "01/01/2017",
  });

  const buffer = await workbook.xlsx.writeBuffer();

  return new NextResponse(Buffer.from(buffer), {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="mau_nhap_hoc_sinh.xlsx"',
    },
  });
}

