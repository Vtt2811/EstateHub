import { jest } from '@jest/globals';

const mockUserFindMany = jest.fn();
const mockPostFindMany = jest.fn();

await jest.unstable_mockModule('../lib/prisma.js', () => ({
  default: {
    user: {
      findMany: mockUserFindMany,
    },
    post: {
      findMany: mockPostFindMany,
    },
  },
}));

const { getPostStats } = await import('../controllers/post.controller.js');

const createMockRes = () => {
  const res = {
    headers: {},
    statusCode: null,
    body: null,
    set: jest.fn((key, value) => {
      res.headers[key] = value;
      return res;
    }),
    status: jest.fn((code) => {
      res.statusCode = code;
      return res;
    }),
    json: jest.fn((data) => {
      res.body = data;
      return res;
    }),
  };
  return res;
};

describe('getPostStats Controller', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('returns real counts for active registeredUsers, unique normalized citiesCovered, and propertiesListed', async () => {
    mockUserFindMany.mockResolvedValue([
      { isSuspended: false },
      { isSuspended: false },
      { isSuspended: true },
      { isSuspended: false },
    ]);
    mockPostFindMany.mockResolvedValue([
      { city: 'Mumbai' },
      { city: ' mumbai ' },
      { city: 'Pune' },
      { city: 'Delhi' },
      { city: '' },
    ]);

    const res = createMockRes();
    await getPostStats({}, res);

    expect(mockUserFindMany).toHaveBeenCalledWith({
      where: {
        role: { in: ['BUYER', 'SELLER', 'AGENT'] },
      },
      select: { isSuspended: true },
    });
    expect(mockPostFindMany).toHaveBeenCalledWith({
      where: { verificationStatus: 'VERIFIED' },
      select: { city: true },
    });
    expect(res.headers['Cache-Control']).toBe('no-store');
    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual({
      registeredUsers: 3,
      citiesCovered: 3,
      propertiesListed: 5,
    });
  });

  it('returns updated counts when users or verified posts change', async () => {
    mockUserFindMany
      .mockResolvedValueOnce([{ isSuspended: false }, { isSuspended: false }])
      .mockResolvedValueOnce([{ isSuspended: false }, { isSuspended: false }, { isSuspended: false }]);
    mockPostFindMany
      .mockResolvedValueOnce([{ city: 'Mumbai' }])
      .mockResolvedValueOnce([{ city: 'Mumbai' }, { city: 'Bangalore' }]);

    const res1 = createMockRes();
    await getPostStats({}, res1);
    expect(res1.body).toEqual({
      registeredUsers: 2,
      citiesCovered: 1,
      propertiesListed: 1,
    });

    const res2 = createMockRes();
    await getPostStats({}, res2);
    expect(res2.body).toEqual({
      registeredUsers: 3,
      citiesCovered: 2,
      propertiesListed: 2,
    });
  });

  it('returns 500 when database query fails', async () => {
    mockUserFindMany.mockRejectedValue(new Error('DB error'));
    const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

    const res = createMockRes();
    await getPostStats({}, res);

    expect(res.statusCode).toBe(500);
    expect(res.body).toEqual({ message: 'Failed to get stats' });
    consoleSpy.mockRestore();
  });
});
