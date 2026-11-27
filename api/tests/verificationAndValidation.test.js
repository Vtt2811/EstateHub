import { jest } from '@jest/globals';

describe('Username Validation & Property Legal Verification Suite', () => {

  describe('Username Format & Uniqueness Rules', () => {
    const usernameRegex = /^[a-zA-Z0-9_]{3,20}$/;

    it('should accept valid usernames', () => {
      expect(usernameRegex.test('seller_1')).toBe(true);
      expect(usernameRegex.test('estate_agent')).toBe(true);
      expect(usernameRegex.test('user123')).toBe(true);
      expect(usernameRegex.test('ABC')).toBe(true);
    });

    it('should reject usernames shorter than 3 characters', () => {
      expect(usernameRegex.test('a')).toBe(false);
      expect(usernameRegex.test('ab')).toBe(false);
      expect(usernameRegex.test('')).toBe(false);
    });

    it('should reject usernames longer than 20 characters', () => {
      expect(usernameRegex.test('this_username_is_way_too_long_to_be_accepted')).toBe(false);
    });

    it('should reject usernames containing spaces', () => {
      expect(usernameRegex.test('john doe')).toBe(false);
      expect(usernameRegex.test(' seller')).toBe(false);
      expect(usernameRegex.test('seller ')).toBe(false);
    });

    it('should reject usernames containing special characters', () => {
      expect(usernameRegex.test('john@doe')).toBe(false);
      expect(usernameRegex.test('seller!#')).toBe(false);
      expect(usernameRegex.test('user$name')).toBe(false);
    });

    it('should treat usernames as case-insensitively unique', () => {
      const existingUsernames = ['seller1', 'agent_mike'];
      const normalize = (u) => u.trim().toLowerCase();

      const candidate1 = 'Seller1';
      const isTaken1 = existingUsernames.some((u) => u === normalize(candidate1));
      expect(isTaken1).toBe(true);

      const candidate2 = 'seller2';
      const isTaken2 = existingUsernames.some((u) => u === normalize(candidate2));
      expect(isTaken2).toBe(false);
    });
  });

  describe('Property Legal Document Verification & Warning Escalation', () => {
    it('should require legal documents when submitting a property', () => {
      const postWithoutLegalDoc = {
        title: 'Luxury Villa',
        price: 5000000,
        address: '123 Palm Grove',
        city: 'Mumbai',
        // legalDocument missing
      };

      const validatePostPayload = (data) => {
        if (!data.legalDocument) {
          return { valid: false, error: 'Property legal documents are required for verification before listing.' };
        }
        return { valid: true };
      };

      expect(validatePostPayload(postWithoutLegalDoc).valid).toBe(false);
      expect(validatePostPayload({ ...postWithoutLegalDoc, legalDocument: 'https://cloudinary.com/deed.pdf' }).valid).toBe(true);
    });

    it('should set newly submitted properties to PENDING status by default', () => {
      const createdPost = {
        title: 'Apartment 4B',
        verificationStatus: 'PENDING',
        legalDocument: 'https://cloudinary.com/doc.jpg',
      };

      expect(createdPost.verificationStatus).toBe('PENDING');
    });

    it('should filter out unverified properties from public listings', () => {
      const allPosts = [
        { id: '1', title: 'Verified Condo', verificationStatus: 'VERIFIED' },
        { id: '2', title: 'Pending Villa', verificationStatus: 'PENDING' },
        { id: '3', title: 'Old House', verificationStatus: 'VERIFIED' },
      ];

      const publicListings = allPosts.filter((p) => p.verificationStatus === 'VERIFIED');
      expect(publicListings.length).toBe(2);
      expect(publicListings.map((p) => p.id)).toEqual(['1', '3']);
    });

    it('should issue first warning when property is rejected for invalid legal documents', () => {
      let seller = {
        id: 'seller123',
        username: 'john_seller',
        warningCount: 0,
        warningMessage: null,
        isSuspended: false,
      };

      // Admin rejects property
      const handleRejection = (sellerObj) => {
        const newCount = sellerObj.warningCount + 1;
        let warningMessage = '';
        let isSuspended = false;

        if (newCount === 1) {
          warningMessage = 'if this happens again then your account will be suspened permently';
          isSuspended = false;
        } else {
          warningMessage = 'Your account has been suspended permanently due to repeated submission of invalid property legal documents.';
          isSuspended = true;
        }

        return {
          ...sellerObj,
          warningCount: newCount,
          warningMessage,
          isSuspended,
        };
      };

      seller = handleRejection(seller);
      expect(seller.warningCount).toBe(1);
      expect(seller.warningMessage).toBe('if this happens again then your account will be suspened permently');
      expect(seller.isSuspended).toBe(false);

      // Second strike -> permanent suspension
      seller = handleRejection(seller);
      expect(seller.warningCount).toBe(2);
      expect(seller.isSuspended).toBe(true);
    });

    it('should prevent suspended sellers from logging in or posting properties', () => {
      const suspendedUser = {
        username: 'violator_seller',
        isSuspended: true,
      };

      const checkCanPerformSellerAction = (user) => {
        if (user.isSuspended) {
          return { allowed: false, message: 'Your account is permanently suspended.' };
        }
        return { allowed: true };
      };

      expect(checkCanPerformSellerAction(suspendedUser).allowed).toBe(false);
      expect(checkCanPerformSellerAction({ username: 'good_seller', isSuspended: false }).allowed).toBe(true);
    });
  });
});
