import Router from "next/router";

const toRoute = (path) => {
  if (!path || path === "home") return "/";
  if (path === "customers") return "/customers";
  if (path.startsWith("customers/filter/")) return `/customers?filter=${path.split("/")[2]}`;
  if (path === "pick/order") return "/customers?pick=order";
  if (path === "pick/collect") return "/customers?pick=collect";
  if (path.startsWith("customers/")) return `/${path}`;
  if (path === "schemes") return "/schemes";
  if (path.startsWith("schemes/")) return `/${path}`;
  const add = path.match(/^route\/(\d+)\/add$/);
  if (add) return `/route/add?day=${add[1]}`;
  const day = path.match(/^route\/(\d+)$/);
  if (day) return `/route?day=${day[1]}`;
  if (path === "route") return "/route";
  if (path === "day") return "/day";
  if (path === "account") return "/account";
  return `/${path}`;
};

export const go = (path) => Router.push(toRoute(path));
export const swap = (path) => Router.replace(toRoute(path));
export const back = (fallback = "home") => {
  if (typeof window !== "undefined" && window.history.length > 1) Router.back();
  else Router.replace(toRoute(fallback));
};
