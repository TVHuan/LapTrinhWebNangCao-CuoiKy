import { changeApplicationStatusSchema } from './application.schema';

const future = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString();
const past = new Date(Date.now() - 60 * 60 * 1000).toISOString();

describe('changeApplicationStatusSchema: lịch phỏng vấn', () => {
  it('nhận lịch trực tiếp ở tương lai khi chuyển sang INTERVIEW', () => {
    const result = changeApplicationStatusSchema.safeParse({
      to: 'INTERVIEW',
      interview: { at: future, mode: 'ONSITE', location: 'Tầng 5, 18 Lê Duẩn, Đà Nẵng' },
    });
    expect(result.success).toBe(true);
  });

  it('từ chối thời điểm đã qua', () => {
    const result = changeApplicationStatusSchema.safeParse({
      to: 'INTERVIEW',
      interview: { at: past, mode: 'ONSITE', location: 'Văn phòng' },
    });
    expect(result.success).toBe(false);
  });

  it('phỏng vấn online phải có link http/https', () => {
    const bad = changeApplicationStatusSchema.safeParse({
      to: 'INTERVIEW',
      interview: { at: future, mode: 'ONLINE', location: 'Google Meet' },
    });
    const good = changeApplicationStatusSchema.safeParse({
      to: 'INTERVIEW',
      interview: { at: future, mode: 'ONLINE', location: 'https://meet.google.com/abc-defg-hij' },
    });
    expect(bad.success).toBe(false);
    expect(good.success).toBe(true);
  });

  it('không cho gửi lịch phỏng vấn với trạng thái khác', () => {
    const result = changeApplicationStatusSchema.safeParse({
      to: 'PASSED',
      interview: { at: future, mode: 'ONSITE', location: 'Văn phòng' },
    });
    expect(result.success).toBe(false);
  });

  it('INTERVIEW không kèm lịch vẫn hợp lệ (tương thích client cũ)', () => {
    expect(changeApplicationStatusSchema.safeParse({ to: 'INTERVIEW' }).success).toBe(true);
  });
});
