export type SiteBuilderState = {
  status: "idle" | "saved" | "published" | "error";
  message: string;
};

export const initialSiteBuilderState: SiteBuilderState = {
  status: "idle",
  message: "",
};

export type SiteBuilderVersion = {
  id: string;
  status: string;
  note: string;
  createdAt: string;
  restore: () => Promise<void>;
};
