declare global {
  namespace Express {
    interface Request {
      id: string;
      admin?: {
        id: string;
        email: string;
        name: string;
        role: string;
      };
    }
  }
}

export {};
