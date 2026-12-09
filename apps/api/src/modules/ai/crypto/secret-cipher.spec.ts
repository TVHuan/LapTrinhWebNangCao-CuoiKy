import { decryptSecret, encryptSecret, maskApiKey } from './secret-cipher';

describe('secret-cipher (mã hoá API key của nhà cung cấp AI)', () => {
  const secret = 'khoa-bi-mat-dung-cho-test-0123456789';

  it('giải mã ra đúng chuỗi gốc, và mỗi lần mã hoá cho kết quả khác nhau (IV ngẫu nhiên)', () => {
    const a = encryptSecret('sk-live-abc123', secret);
    const b = encryptSecret('sk-live-abc123', secret);
    expect(a).not.toBe(b);
    expect(a.split(':')).toHaveLength(3);
    expect(a).not.toContain('sk-live-abc123');
    expect(decryptSecret(a, secret)).toBe('sk-live-abc123');
    expect(decryptSecret(b, secret)).toBe('sk-live-abc123');
  });

  it('trả null khi sai khoá, dữ liệu bị sửa hoặc sai định dạng', () => {
    const payload = encryptSecret('sk-live-abc123', secret);
    expect(decryptSecret(payload, 'khoa-khac')).toBeNull();

    const [iv, tag, data] = payload.split(':');
    const tampered = Buffer.from(data ?? '', 'base64');
    tampered.writeUInt8(tampered.readUInt8(0) ^ 0xff, 0);
    expect(decryptSecret(`${iv}:${tag}:${tampered.toString('base64')}`, secret)).toBeNull();

    expect(decryptSecret('khong-co-dau-hai-cham', secret)).toBeNull();
    expect(decryptSecret('a:b', secret)).toBeNull();
    expect(decryptSecret('', secret)).toBeNull();
  });

  it('che API key: giữ 4 ký tự đầu và cuối, key ngắn thì che hết', () => {
    expect(maskApiKey('  sk-abcdefghijkl  ')).toBe('sk-a...ijkl');
    expect(maskApiKey('12345678')).toBe('****');
    expect(maskApiKey('')).toBe('****');
  });
});
