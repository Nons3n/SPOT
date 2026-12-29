import { useQuery } from "@tanstack/react-query";

import { places } from "../services/places";

const HOUR = 60 * 60 * 1000;

export const useCategories = () =>
  useQuery({ queryKey: ["categories"], queryFn: places.categories, staleTime: HOUR });

export const useCities = () =>
  useQuery({ queryKey: ["cities"], queryFn: places.cities, staleTime: HOUR });
