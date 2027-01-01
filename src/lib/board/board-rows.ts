import type { BoardMember } from "./board-member";
import { boardRoleIndex, compareBoardRoles, BoardRole } from "./board-role";

export type Badge = { kind: "star" | "boulon"; gold: boolean };

export type BoardPerson = {
  name: string;
  roles: BoardRole[];
  badges: Badge[];
};

export type BoardRow = {
  size: "first" | "second" | "third" | "fourth";
  people: BoardPerson[];
};

function badgesOf({ stars, boulons }: BoardMember): Badge[] {
  const kind = stars ? "star" : "boulon";
  return (stars ?? boulons ?? [])
    .filter((value) => value !== undefined)
    .map((value) => ({ kind, gold: value === "G" }));
}

export function boardPeople(members: BoardMember[]): BoardPerson[] {
  const people = new Map<string, BoardPerson>();
  for (const member of members) {
    const person = people.get(member.name);
    if (person) person.roles.push(member.boardRole);
    else
      people.set(member.name, {
        name: member.name,
        roles: [member.boardRole],
        badges: badgesOf(member),
      });
  }
  for (const { roles } of people.values())
    roles.sort((a, b) => compareBoardRoles(a, b) || 0);
  return [...people.values()].sort(
    (a, b) =>
      compareBoardRoles(a.roles[0], b.roles[0]) || a.name.localeCompare(b.name),
  );
}

export function boardRows(people: BoardPerson[]): BoardRow[] {
  const between = (from: number, to: number) =>
    people.filter(({ roles }) => {
      const index = boardRoleIndex[roles[0]];
      return index >= from && index <= to;
    });
  const rows: BoardRow[] = [
    { size: "first", people: between(1, 2) },
    { size: "second", people: between(3, 5) },
    { size: "third", people: between(6, Number.MAX_SAFE_INTEGER) },
    { size: "fourth", people: between(Infinity, Infinity) },
  ];
  return rows.filter((row) => row.people.length > 0);
}

export function badgesLabel(badges: Badge[]): string {
  if (badges.length === 0) return "";
  const gold = badges.filter((badge) => badge.gold).length;
  const silver = badges.length - gold;
  const counts = [
    gold > 0 && `${gold} gouden`,
    silver > 0 && `${silver} zilveren`,
  ].filter(Boolean);
  const [one, many] =
    badges[0].kind === "star" ? ["ster", "sterren"] : ["boulon", "boulons"];
  return `${counts.join(" en ")} ${(silver || gold) === 1 ? one : many}`;
}
