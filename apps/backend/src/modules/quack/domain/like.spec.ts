import { summarizeLikes } from './like';

// Rules R1 to R4 of cases.md, as seen by one viewer.
describe('summarizeLikes', () => {
  it('R1: a like adds one', () => {
    expect(summarizeLikes([], 'me')).toEqual({
      likeCount: 0,
      isLikedByMe: false,
    });
    expect(summarizeLikes(['me'], 'me')).toEqual({
      likeCount: 1,
      isLikedByMe: true,
    });
  });

  it('R2: taking back removes one', () => {
    expect(summarizeLikes(['me'], 'me').likeCount).toBe(1);
    expect(summarizeLikes([], 'me')).toEqual({
      likeCount: 0,
      isLikedByMe: false,
    });
  });

  it('R3: likes from different people add up, for each viewer', () => {
    const likers = ['duck', 'deep'];
    expect(summarizeLikes(likers, 'deep')).toEqual({
      likeCount: 2,
      isLikedByMe: true,
    });
    expect(summarizeLikes(likers, 'duck')).toEqual({
      likeCount: 2,
      isLikedByMe: true,
    });
    expect(summarizeLikes(likers, 'admin')).toEqual({
      likeCount: 2,
      isLikedByMe: false,
    });
  });

  it("R4: taking back leaves other people's likes", () => {
    const afterDuckTookBack = ['deep'];
    expect(summarizeLikes(afterDuckTookBack, 'duck')).toEqual({
      likeCount: 1,
      isLikedByMe: false,
    });
    expect(summarizeLikes(afterDuckTookBack, 'deep')).toEqual({
      likeCount: 1,
      isLikedByMe: true,
    });
  });
});
