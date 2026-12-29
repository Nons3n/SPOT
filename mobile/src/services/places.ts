import type {
  Category,
  City,
  Coordinates,
  Page,
  Place,
  Proposal,
  ProposalInput,
} from "../types";
import { request } from "./api";

export type PlaceFilters = {
  search?: string;
  categories?: string[];
  near?: Coordinates | null;
  bbox?: string;
  page?: number;
  pageSize?: number;
};

function query({ search, categories, near, bbox, page, pageSize }: PlaceFilters) {
  const params: string[] = [];
  const add = (key: string, value: string | number) =>
    params.push(`${key}=${encodeURIComponent(value)}`);
  if (search?.trim()) add("search", search.trim());
  if (categories?.length) add("categories", categories.join(","));
  if (near) add("near", `${near.lat},${near.lng}`);
  if (bbox) add("bbox", bbox);
  if (page) add("page", page);
  if (pageSize) add("page_size", pageSize);
  return params.length ? `?${params.join("&")}` : "";
}

export const places = {
  cities: () => request<City[]>("cities/"),
  categories: () => request<Category[]>("categories/"),
  list: (filters: PlaceFilters) => request<Page<Place>>(`places/${query(filters)}`),
  get: (id: number) => request<Place>(`places/${id}/`),
  proposals: (page: number) => request<Page<Proposal>>(`me/proposals/?page=${page}`),
  proposal: (id: number) => request<Proposal>(`me/proposals/${id}/`),
  propose: (body: ProposalInput) =>
    request<Proposal>("me/proposals/", { method: "POST", body }),
  updateProposal: (id: number, body: ProposalInput) =>
    request<Proposal>(`me/proposals/${id}/`, { method: "PATCH", body }),
};
