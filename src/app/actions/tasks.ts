"use server";

import { z } from "zod";
import { todayInTz } from "@/lib/dates";
import { suggestSmallSteps } from "@/lib/sentiment/analyze";
import { dateStr, type TaskInput } from "@/lib/validation";
import { getPreferences } from "@/server/services/preferences";
import * as tasks from "@/server/services/tasks";
import { run } from "./run";

const id = z.string().min(1).max(64);

export async function createTaskAction(input: TaskInput) {
  return run((userId, db) => tasks.createTask(db, userId, input));
}

export async function updateTaskAction(taskId: string, input: TaskInput) {
  return run((userId, db) => tasks.updateTask(db, userId, id.parse(taskId), input));
}

export async function setTaskDoneAction(taskId: string, done: boolean) {
  return run((userId, db) => tasks.setTaskDone(db, userId, id.parse(taskId), z.boolean().parse(done)));
}

export async function setSubtaskDoneAction(subtaskId: string, done: boolean) {
  return run((userId, db) => tasks.setSubtaskDone(db, userId, id.parse(subtaskId), z.boolean().parse(done)));
}

export async function addSubtasksAction(taskId: string, titles: string[]) {
  return run((userId, db) => tasks.addSubtasks(db, userId, id.parse(taskId), z.array(z.string().max(200)).max(20).parse(titles)));
}

export async function archiveTaskAction(taskId: string, archived: boolean) {
  return run((userId, db) => tasks.archiveTask(db, userId, id.parse(taskId), z.boolean().parse(archived)));
}

export async function deleteTaskAction(taskId: string) {
  return run((userId, db) => tasks.deleteTask(db, userId, id.parse(taskId)));
}

export async function reorderTasksAction(ids: string[]) {
  return run((userId, db) => tasks.reorderTasks(db, userId, z.array(id).max(500).parse(ids)), { revalidate: false });
}

export async function rescheduleTasksAction(ids: string[], dueDate: string | null) {
  return run((userId, db) =>
    tasks.rescheduleTasks(db, userId, z.array(id).max(500).parse(ids), dueDate === null ? null : dateStr.parse(dueDate)),
  );
}

export async function previewResetDayAction() {
  return run(
    async (userId, db) => {
      const prefs = await getPreferences(db, userId);
      return tasks.planResetDay(db, userId, todayInTz(prefs.timeZone));
    },
    { revalidate: false },
  );
}

export async function applyResetDayAction() {
  return run(async (userId, db) => {
    const prefs = await getPreferences(db, userId);
    const plan = await tasks.applyResetDay(db, userId, todayInTz(prefs.timeZone));
    return { kept: plan.keep.length, moved: plan.move.length };
  });
}

export async function suggestStepsAction(title: string) {
  return run(
    async (userId, db) => {
      const prefs = await getPreferences(db, userId);
      return suggestSmallSteps(z.string().trim().min(1).max(200).parse(title), prefs.aiEnabled);
    },
    { revalidate: false },
  );
}
