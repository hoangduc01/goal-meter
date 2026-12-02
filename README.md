# Goal meter

Mod cho Claude Code đo khối lượng việc Claude làm trong phiên. Bảng bên cạnh chat cho thấy tổng thời gian phiên, số việc (mỗi yêu cầu bạn gửi là một việc) đã xong trên tổng, số thao tác (lời gọi công cụ), số lỗi, biểu đồ theo loại công cụ và danh sách thao tác gần đây kèm thời gian từng cái. Dòng trạng thái luôn hiện tóm tắt. Gõ /goal-meter để mở lại bảng.

## Cài đặt

Trong Claude Code ở terminal, gõ:

```
/plugin install goal-meter --marketplace hoangduc01/goal-meter
```

Gõ `y` để thêm marketplace, rồi chọn scope **user** để áp dụng cho mọi dự án.

Hoặc từ dòng lệnh:

```bash
claude plugin marketplace add hoangduc01/goal-meter
claude plugin install goal-meter@goal-meter
```
