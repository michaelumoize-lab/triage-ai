"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { updatePatient } from "@/actions/patients";
import type { Patient } from "@prisma/client";

interface EditPatientFormProps {
  patient: Patient;
}

export function EditPatientForm({ patient }: EditPatientFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [formData, setFormData] = useState({
    name: patient.name ?? "",
    age: patient.age?.toString() ?? "",
    gender: patient.gender ?? "",
    bloodType: patient.bloodType ?? "UNKNOWN",
    phone: patient.phone ?? "",
    email: patient.email ?? "",
    address: patient.address ?? "",
    allergies: patient.allergies ?? "",
    chronicConditions: Array.isArray(patient.chronicConditions)
      ? patient.chronicConditions.join(", ")
      : "",
    medications: Array.isArray(patient.medications)
      ? patient.medications.join(", ")
      : "",
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const age = Number(formData.age);
    if (formData.age && (isNaN(age) || age < 0 || age > 150)) {
      toast.error("Please enter a valid age (0-150)");
      return;
    }

    startTransition(async () => {
      try {
        const formDataObj = new FormData();
        formDataObj.append("name", formData.name);
        formDataObj.append("age", formData.age);
        formDataObj.append("gender", formData.gender);
        formDataObj.append("bloodType", formData.bloodType);
        formDataObj.append("phone", formData.phone);
        formDataObj.append("email", formData.email);
        formDataObj.append("address", formData.address);
        formDataObj.append("allergies", formData.allergies);
        formDataObj.append("chronicConditions", formData.chronicConditions);
        formDataObj.append("medications", formData.medications);

        await updatePatient(patient.id, formDataObj);
        toast.success("Patient record updated");
        router.push(`/patients/${patient.id}`);
        router.refresh();
      } catch (error) {
        toast.error(
          error instanceof Error ? error.message : "Failed to update patient",
        );
      }
    });
  };

  return (
    <Card className="border-border/80 shadow-2xs">
      <CardHeader className="pb-4 border-b border-border/60">
        <CardTitle className="text-base font-semibold">
          Edit Patient Record
        </CardTitle>
        <CardDescription className="text-xs">
          Update demographics, contact details, and clinical background.
        </CardDescription>
      </CardHeader>
      <CardContent className="p-5 sm:p-6">
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Demographics */}
          <div className="space-y-4">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Demographics
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="name">Full Name *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, name: e.target.value }))
                  }
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="age">Age</Label>
                <Input
                  id="age"
                  type="number"
                  min={0}
                  max={150}
                  value={formData.age}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, age: e.target.value }))
                  }
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="gender">Gender</Label>
                <Select
                  value={formData.gender || undefined}
                  onValueChange={(val) =>
                    setFormData((prev) => ({ ...prev, gender: val ?? "" }))
                  }
                >
                  <SelectTrigger id="gender">
                    <SelectValue placeholder="Select gender" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="MALE">Male</SelectItem>
                    <SelectItem value="FEMALE">Female</SelectItem>
                    <SelectItem value="OTHER">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="bloodType">Blood Type</Label>
                <Select
                  value={formData.bloodType}
                  onValueChange={(val) =>
                    setFormData((prev) => ({
                      ...prev,
                      bloodType: val ?? "UNKNOWN",
                    }))
                  }
                >
                  <SelectTrigger id="bloodType">
                    <SelectValue placeholder="Select blood type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="A_POSITIVE">A+</SelectItem>
                    <SelectItem value="A_NEGATIVE">A−</SelectItem>
                    <SelectItem value="B_POSITIVE">B+</SelectItem>
                    <SelectItem value="B_NEGATIVE">B−</SelectItem>
                    <SelectItem value="AB_POSITIVE">AB+</SelectItem>
                    <SelectItem value="AB_NEGATIVE">AB−</SelectItem>
                    <SelectItem value="O_POSITIVE">O+</SelectItem>
                    <SelectItem value="O_NEGATIVE">O−</SelectItem>
                    <SelectItem value="UNKNOWN">Unknown</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {/* Contact */}
          <div className="space-y-4 pt-5 border-t border-border/60">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Contact Information
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="phone">Phone</Label>
                <Input
                  id="phone"
                  type="tel"
                  value={formData.phone}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, phone: e.target.value }))
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, email: e.target.value }))
                  }
                />
              </div>
              <div className="space-y-1.5 md:col-span-2">
                <Label htmlFor="address">Address</Label>
                <Input
                  id="address"
                  value={formData.address}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      address: e.target.value,
                    }))
                  }
                />
              </div>
            </div>
          </div>

          {/* Clinical Background */}
          <div className="space-y-4 pt-5 border-t border-border/60">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Clinical Background
            </p>
            <div className="space-y-1.5">
              <Label htmlFor="allergies">Allergies</Label>
              <Input
                id="allergies"
                placeholder="e.g., Penicillin, Peanuts"
                value={formData.allergies}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    allergies: e.target.value,
                  }))
                }
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="chronicConditions">Chronic Conditions</Label>
              <Input
                id="chronicConditions"
                placeholder="e.g., Diabetes, Hypertension (comma separated)"
                value={formData.chronicConditions}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    chronicConditions: e.target.value,
                  }))
                }
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="medications">Current Medications</Label>
              <Input
                id="medications"
                placeholder="e.g., Metformin, Lisinopril (comma separated)"
                value={formData.medications}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    medications: e.target.value,
                  }))
                }
              />
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-wrap items-center justify-end gap-2.5 pt-5 border-t border-border/60">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.push(`/patients/${patient.id}`)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending && (
                <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
              )}
              {isPending ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
