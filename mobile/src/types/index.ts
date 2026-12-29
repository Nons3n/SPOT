export type Coordinates = { lat: number; lng: number };

export type Category = { name: string; slug: string };

export type City = {
  name: string;
  slug: string;
  center: Coordinates;
  radius_km: number;
};

/** Direcciones de una foto, en tamaño grande y en miniatura. */
export type Cover = { image: string; thumbnail: string };

export type Place = {
  id: number;
  name: string;
  description: string;
  address: string;
  location: Coordinates;
  city: string;
  categories: Category[];
  cover: Cover | null;
  distance_m: number | null;
};

export type ProposalStatus =
  | "pending"
  | "changes_requested"
  | "approved"
  | "rejected";

export type Proposal = Omit<Place, "categories" | "cover" | "distance_m"> & {
  categories: string[];
  status: ProposalStatus;
  created_at: string;
  reviews: { decision: string; reason: string; created_at: string }[];
  possible_duplicates: Place[];
};

export type ProposalInput = Pick<
  Proposal,
  "name" | "description" | "address" | "location" | "categories"
>;

export type Me = {
  id: number;
  email: string;
  role: "user" | "moderator" | "admin";
  display_name: string;
  bio: string;
};

export type Photo = Cover & {
  id: number;
  width: number;
  height: number;
  author: string;
  likes: number;
  liked: boolean;
  mine: boolean;
  created_at: string;
};

export type PhotoStatus = "pending" | "approved" | "rejected";

export type OwnPhoto = Pick<Photo, "id" | "image" | "thumbnail" | "created_at"> & {
  place: { id: number; name: string };
  status: PhotoStatus;
  reviews: { decision: string; reason: string; created_at: string }[];
};

export type ReportReason =
  | "inappropriate"
  | "privacy"
  | "copyright"
  | "wrong_place"
  | "other";

export type Page<T> = { count: number; next: string | null; results: T[] };
