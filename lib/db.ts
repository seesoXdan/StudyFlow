"use client";

import {
  addDoc,
  deleteDoc,
  deleteField,
  getDocs,
  setDoc,
  updateDoc,
  serverTimestamp,
  query,
  type QueryConstraint,
  type DocumentData,
} from "firebase/firestore";
import { colRef, docRef } from "./paths";
import type { CollectionName } from "@/types";

/** Current time as an ISO string (used for createdAt/updatedAt on records). */
export function nowISO(): string {
  return new Date().toISOString();
}

/**
 * Firestore는 undefined를 거부한다 (저장 전체가 실패한다). 새 문서에서는 그
 * 필드를 빼고 저장한다. 배열 안의 객체까지 훑되, serverTimestamp()나
 * arrayUnion() 같은 특수 값은 건드리지 않는다.
 */
function withoutUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.filter((v) => v !== undefined).map(withoutUndefined) as T;
  }
  if (
    value !== null &&
    typeof value === "object" &&
    Object.getPrototypeOf(value) === Object.prototype
  ) {
    return Object.fromEntries(
      Object.entries(value)
        .filter(([, v]) => v !== undefined)
        .map(([k, v]) => [k, withoutUndefined(v)])
    ) as T;
  }
  return value;
}

/** 기존 문서를 고칠 때는 undefined를 "이 필드를 지운다"로 바꾼다. */
function patchFields(data: DocumentData): DocumentData {
  return Object.fromEntries(
    Object.entries(data).map(([k, v]) => [
      k,
      v === undefined ? deleteField() : withoutUndefined(v),
    ])
  );
}

/** Add a new document with an auto id. Returns the created id. */
export async function createDoc<T extends DocumentData>(
  name: CollectionName,
  data: T
): Promise<string> {
  const ts = nowISO();
  const ref = await addDoc(colRef(name), {
    ...withoutUndefined(data),
    createdAt: ts,
    updatedAt: ts,
    _serverUpdatedAt: serverTimestamp(),
  });
  return ref.id;
}

/** Create or overwrite a document at a known id (used for date-keyed records). */
export async function upsertDoc<T extends DocumentData>(
  name: CollectionName,
  id: string,
  data: T,
  { merge = true }: { merge?: boolean } = {}
): Promise<void> {
  const ts = nowISO();
  await setDoc(
    docRef(name, id),
    {
      ...(merge ? patchFields(data) : withoutUndefined(data)),
      updatedAt: ts,
      _serverUpdatedAt: serverTimestamp(),
    },
    { merge }
  );
}

/** Patch an existing document. */
export async function patchDoc(
  name: CollectionName,
  id: string,
  patch: DocumentData
): Promise<void> {
  await updateDoc(docRef(name, id), {
    ...patchFields(patch),
    updatedAt: nowISO(),
    _serverUpdatedAt: serverTimestamp(),
  });
}

/** Delete a document. */
export async function removeDoc(
  name: CollectionName,
  id: string
): Promise<void> {
  await deleteDoc(docRef(name, id));
}

/** Read a collection once (optionally filtered). */
export async function readCollection<T>(
  name: CollectionName,
  ...constraints: QueryConstraint[]
): Promise<(T & { id: string })[]> {
  const snap = await getDocs(query(colRef(name), ...constraints));
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as T) }));
}
