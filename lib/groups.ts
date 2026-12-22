import { randomBytes, randomUUID } from "crypto";
import type { Db } from "mongodb";
import type { GroupDoc, MembershipDoc, UserDoc } from "@/lib/types";

const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function newInviteCode() {
  const bytes = randomBytes(6);
  return [...bytes].map((byte) => alphabet[byte % alphabet.length]).join("");
}

export async function listGroupsForUser(db: Db, userId: string) {
  const memberships = await db.collection<MembershipDoc>("memberships").find({ userId }).toArray();
  const groupIds = memberships.map((membership) => membership.groupId);
  const groups = await db
    .collection<GroupDoc>("groups")
    .find({ _id: { $in: groupIds } })
    .toArray();
  const counts = await db
    .collection<MembershipDoc>("memberships")
    .aggregate<{ _id: string; count: number }>([
      { $match: { groupId: { $in: groupIds } } },
      { $group: { _id: "$groupId", count: { $sum: 1 } } },
    ])
    .toArray();
  const countByGroup = new Map(counts.map((row) => [row._id, row.count]));

  return groups
    .map((group) => {
      const membership = memberships.find((item) => item.groupId === group._id);
      return {
        id: group._id,
        name: group.name,
        inviteCode: group.inviteCode,
        role: membership?.role ?? "member",
        memberCount: countByGroup.get(group._id) ?? 1,
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}

export async function membersForGroup(db: Db, groupId: string) {
  const memberships = await db.collection<MembershipDoc>("memberships").find({ groupId }).toArray();
  const users = await db
    .collection<UserDoc>("users")
    .find({ _id: { $in: memberships.map((membership) => membership.userId) } })
    .toArray();

  return memberships
    .map((membership) => {
      const user = users.find((item) => item._id === membership.userId);
      return {
        id: membership.userId,
        name: user?.name ?? "Family member",
        email: user?.email ?? "",
        image: user?.image ?? null,
        role: membership.role,
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}

export async function deleteGroup(db: Db, groupId: string) {
  await Promise.all([
    db.collection("groups").deleteOne({ _id: groupId }),
    db.collection("memberships").deleteMany({ groupId }),
    db.collection("meals").deleteMany({ groupId }),
    db.collection("grocery").deleteMany({ groupId }),
    db.collection("messages").deleteMany({ groupId }),
    db.collection<UserDoc>("users").updateMany({ activeGroupId: groupId }, { $set: { activeGroupId: null } }),
  ]);
}

export function newId() {
  return randomUUID();
}
