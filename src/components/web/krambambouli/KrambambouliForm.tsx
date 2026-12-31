import { useMemo, useRef, useState } from "react";
import styles from "./KrambambouliForm.module.css";
import Dialog from "@/components/ui/Dialog";
import {
  DeliveryOptionEnum,
  deliveryOptionEnumSchema,
  type DeliveryZoneData,
  type KrambambouliProductData,
  type PickupLocationData,
} from "@/lib/domain/krambambouli";
import { revalidateLogic, useForm } from "@tanstack/react-form";
import z4 from "zod/v4";
import { productSchema } from "@/lib/domain/products";
import { Button } from "@/components/ui/Button";
import Field from "@/components/ui/Field";
import { firstError } from "@/components/ui/firstError";
import Input from "@/components/ui/Input";
import Radio from "@/components/ui/Radio";
import type { PriceData } from "@/lib/domain/price";
import { API_ROUTES } from "@/lib/routes";
import { orderSchema } from "@/lib/domain/krambambouli/order.schema";

interface Props {
  products: KrambambouliProductData[];
  pickupLocations: PickupLocationData[];
  deliveryLocations?: DeliveryZoneData[];
}

function createPickupStartDate(str: string) {
  const strplit = str.split("/");
  const now = new Date();
  now.setDate(parseInt(strplit[0]));
  now.setMonth(parseInt(strplit[1]) - 1);
  return now;
}

function dateToDDMM(date: Date) {
  return [
    `${String(date.getDate()).padStart(2, "0")}`,
    `${String(date.getMonth() + 1).padStart(2, "0")}`,
  ].join("/");
}

function dateToDDMMYYYY(date: Date) {
  return [dateToDDMM(date), `${String(date.getFullYear())}`].join("/");
}

type ZoneUI = {
  name: string;
  price: PriceData;
  ranges: { from: number; to: number }[];
};

function formatCurrency(amount: number) {
  return new Intl.NumberFormat("nl-BE", {
    style: "currency",
    currency: "EUR",
  }).format(amount / 100);
}

export default function KrambambouliForm({
  products,
  pickupLocations,
  deliveryLocations,
}: Props) {
  const uniqueDeliveryOptions = useMemo(() => {
    if (!deliveryLocations) return deliveryLocations;
    const map = new Map<string, ZoneUI>();
    for (const loc of deliveryLocations) {
      if (!map.has(loc.name))
        map.set(loc.name, {
          name: loc.name,
          price: loc.price,
          ranges: [],
        });
      map.get(loc.name)!.ranges.push({
        from: loc.postalCodeFrom,
        to: loc.postalCodeTo,
      });
    }
    return Array.from(map.values());
  }, [deliveryLocations]);
  const [message, setMessage] = useState<{
    variant: "success" | "error";
    title: string;
    text: string;
  } | null>(null);

  const formSchema = useMemo(
    () =>
      z4
        .object({
          cart: z4.array(
            productSchema.extend({ amount: z4.int().nonnegative() }),
          ),
          firstName: z4.string().nonempty(),
          lastName: z4.string().nonempty(),
          email: z4.email().nonempty(),
          deliveryOption: deliveryOptionEnumSchema,
          pickupLocation: z4.int(),
          deliveryZone: z4.string(),
          streetName: z4.string(),
          houseNumber: z4.string(),
          bus: z4.string(),
          postalCode: z4.string(),
          city: z4.string(),
        })
        .superRefine((val, ctx) => {
          if (val.cart.reduce((acc, product) => acc + product.amount, 0) <= 0)
            ctx.addIssue({
              code: "custom",
              path: ["cart"],
              message:
                "Je moet minstens één product aan je winkelmand toevoegen",
            });
          if (val.deliveryOption === DeliveryOptionEnum.pickup) {
            if (!pickupLocations.find((e) => e.id === val.pickupLocation))
              ctx.addIssue({
                code: "invalid_value",
                values: pickupLocations.map((l) => l.id),
                input: val.pickupLocation,
                path: ["pickupLocation"],
                message: "pickupLocation must be a valid location",
              });
          } else if (val.deliveryOption === DeliveryOptionEnum.delivery) {
            if (
              deliveryLocations &&
              !deliveryLocations.find(
                (e) =>
                  e.postalCodeFrom <= Number(val.postalCode) &&
                  e.postalCodeTo >= Number(val.postalCode),
              )
            ) {
              ctx.addIssue({
                code: "custom",
                input: val.postalCode,
                path: [val.postalCode],
                message: "Invalid postcode",
              });
            }
          }
        }),
    [pickupLocations, deliveryLocations],
  );

  const pendingOrder = useRef<{ payload: string; id: string } | null>(null);

  const form = useForm({
    defaultValues: {
      cart: products.map((p) => {
        return { ...p, amount: 0 };
      }),
      firstName: "",
      lastName: "",
      email: "",
      deliveryOption: "",
      pickupLocation: 0,
      deliveryZone: "",
      streetName: "",
      houseNumber: "",
      bus: "",
      postalCode: "",
      city: "",
    },
    // Validate on submit; after a submit, re-check on every change, so a
    // field's error goes away once it's fixed.
    validationLogic: revalidateLogic(),
    validators: {
      onDynamic: formSchema,
    },
    onSubmit: async ({ value }) => {
      const url = API_ROUTES.KRAMBALBOULI.ORDERS.url;
      const commonPayload = {
        email: value.email,
        firstName: value.firstName,
        lastName: value.lastName,
        deliveryOption: value.deliveryOption,
        cart: value.cart.reduce(
          (acc: { productId: number; amount: number }[], i) => {
            if (i.amount > 0) acc.push({ productId: i.id, amount: i.amount });
            return acc;
          },
          [],
        ),
      };
      const payload =
        value.deliveryOption === "pickup"
          ? { ...commonPayload, pickupLocationId: value.pickupLocation }
          : {
              ...commonPayload,
              streetName: value.streetName,
              houseNumber: value.houseNumber,
              bus: value.bus,
              city: value.city,
              postalCode: value.postalCode,
            };
      const serializedPayload = JSON.stringify(payload);
      if (pendingOrder.current?.payload !== serializedPayload)
        pendingOrder.current = {
          payload: serializedPayload,
          id: crypto.randomUUID(),
        };
      const retryText =
        "Er is iets misgegaan tijdens het plaatsen van je bestelling. Probeer het opnieuw: je bestelling wordt niet dubbel geplaatst. Lukt het nog steeds niet, contacteer dan de paginabeheerder.";

      let response: Response;
      try {
        response = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...payload, id: pendingOrder.current.id }),
        });
      } catch (_: any) {
        setMessage({
          variant: "error",
          title: "Er ging iets mis",
          text: "Je bestelling kon niet verstuurd worden. Controleer je internetverbinding en probeer het opnieuw.",
        });
        return;
      }

      if (!response.ok) {
        if (response.status < 500) pendingOrder.current = null;
        const closed = response.status === 403;
        setMessage({
          variant: "error",
          title: closed ? "Bestellen kan niet meer" : "Er ging iets mis",
          text: closed
            ? "De verkoop is intussen gesloten. Je bestelling is niet geplaatst."
            : retryText,
        });
        return;
      }

      let order;
      let emailSent;
      try {
        const responsePayload = await response.json();
        order = orderSchema.parse(responsePayload);
        emailSent = responsePayload.emailSent;
      } catch (e) {
        setMessage({
          variant: "error",
          title: "Er ging iets mis",
          text: retryText,
        });
        return;
      }

      setMessage({
        variant: "success",
        title: "Bestelling ontvangen",
        text:
          emailSent === false
            ? `Bedankt! Jouw bestelling (#${order.orderNumber}) is succesvol ontvangen.\n\nHelaas konden we je geen e-mail met de betalingsinstructies sturen. Contacteer ons om je bestelling te betalen.`
            : `Bedankt! Jouw bestelling (#${order.orderNumber}) is succesvol ontvangen.\n\nWe hebben een e-mail gestuurd met de betalingsinstructies. Check ook je ongewenste mailbox (spam) als je deze niet meteen ziet.`,
      });
      pendingOrder.current = null;
      form.reset();
    },
    onSubmitInvalid: ({ formApi }) => {
      const fieldErrors = Object.values(formApi.state.fieldMeta)
        .flatMap((f) => f?.errors ?? [])
        .map((e) => e.message)
        .filter(Boolean);
      const formErrors = (Object.values(formApi.state.errors) ?? [])
        .map((e) => (typeof e === "string" ? e : e?.message))
        .filter(Boolean);

      const allErrors = [...fieldErrors, ...formErrors];

      setMessage({
        variant: "error",
        title: "Controleer je bestelling",
        text: allErrors[0] ?? "Er is iets misgegaan, probeer het later opnieuw",
      });
    },
  });
  const krambambouliCantus = pickupLocations.find((l) => {
    return l.name
      .toLowerCase()
      .replaceAll(" ", "")
      .includes("krambamboulicantus");
  });

  if (!krambambouliCantus)
    throw Error("No krambamboulicantus as pick up point");
  const match = krambambouliCantus.name.match(/\b(\d{1,2}\/\d{1,2})\b/);
  if (!match) throw Error("No pick up start date");

  const krambambouliCantusDate = createPickupStartDate(match[0]);
  const pickupStartDate = new Date(krambambouliCantusDate);
  pickupStartDate.setDate(pickupStartDate.getDate() + 1);
  const deliveryStartDate = new Date(pickupStartDate);

  const pickupEndDate = new Date(pickupStartDate);
  // Sets the pickupEndDate to the last day of February
  pickupEndDate.setFullYear(pickupStartDate.getFullYear() + 1);
  pickupEndDate.setDate(1);
  pickupEndDate.setMonth(2); // March
  pickupEndDate.setDate(pickupEndDate.getDate() - 1);

  const deliveryEndDate = new Date(deliveryStartDate);
  deliveryEndDate.setDate(deliveryEndDate.getDate() + 10);

  return (
    <div className={styles.formContainer}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          e.stopPropagation();
          form.handleSubmit();
        }}
        method="POST"
      >
        <form.Field name="cart" mode="array">
          {(fields) => (
            <div className={styles.productsContainer}>
              {fields.state.value.map((product, i) => (
                <div key={i} className={styles.product}>
                  <picture className={styles.productImage}>
                    {product.imageUrl ? (
                      <img
                        src={product.imageUrl}
                        alt={product.name + "image"}
                      />
                    ) : (
                      <img alt={product.name + "image"} />
                    )}
                  </picture>
                  <div className={styles.productInfo}>
                    <h3 className={styles.productTitle}>{product.name}</h3>
                    <div className={styles.productDetails}>
                      <p>{product.description}</p>
                    </div>
                    <div className={styles.productFooter}>
                      <p className={styles.productPrice}>
                        {formatCurrency(product.price)}
                      </p>
                      <form.Field name={`cart[${i}].amount`}>
                        {(field) => (
                          <div className={styles.productButtonContainer}>
                            <Button
                              variant="stepper"
                              type="button"
                              onClick={() =>
                                field.handleChange((old) =>
                                  Math.max(0, old - 1),
                                )
                              }
                            >
                              -
                            </Button>
                            <Input
                              className={styles.productInput}
                              type="number"
                              aria-label={`Aantal ${product.name}`}
                              value={field.state.value}
                              onChange={(e) =>
                                field.handleChange(
                                  Math.max(
                                    0,
                                    Math.trunc(Number(e.target.value)),
                                  ),
                                )
                              }
                              name={`${product.id}-quantity`}
                            />
                            <Button
                              variant="stepper"
                              type="button"
                              onClick={() =>
                                field.handleChange((old) =>
                                  Math.max(0, old + 1),
                                )
                              }
                            >
                              +
                            </Button>
                          </div>
                        )}
                      </form.Field>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </form.Field>
        <div className={styles.fieldsContainer}>
          <div className={styles.nameRow}>
            <form.Field name="firstName">
              {(field) => (
                <Field
                  label="Voornaam"
                  error={firstError(field.state.meta.errors)}
                >
                  <Input
                    id={field.name}
                    type="text"
                    placeholder="John"
                    name={field.name}
                    required
                    value={field.state.value}
                    onChange={(e) => field.handleChange(e.target.value)}
                  />
                </Field>
              )}
            </form.Field>
            <form.Field name="lastName">
              {(field) => (
                <Field
                  label="Achternaam"
                  error={firstError(field.state.meta.errors)}
                >
                  <Input
                    id={field.name}
                    type="text"
                    placeholder="Doe"
                    name={field.name}
                    required
                    value={field.state.value}
                    onChange={(e) => field.handleChange(e.target.value)}
                  />
                </Field>
              )}
            </form.Field>
          </div>
          <form.Field name="email">
            {(field) => (
              <Field label="E-mail" error={firstError(field.state.meta.errors)}>
                <Input
                  id={field.name}
                  type="email"
                  required
                  placeholder="john.doe@hotmail.com"
                  value={field.state.value}
                  onChange={(e) => field.handleChange(e.target.value)}
                  name={field.name}
                  autoComplete="email"
                />
              </Field>
            )}
          </form.Field>
          <form.Field name="deliveryOption">
            {(field) => (
              <fieldset className={styles.choiceGroup}>
                <legend>Leveringsopties</legend>
                <Radio
                  name={field.name}
                  id={`${field.name}-${DeliveryOptionEnum.pickup}`}
                  required
                  value={DeliveryOptionEnum.pickup}
                  checked={field.state.value === DeliveryOptionEnum.pickup}
                  onChange={() => field.handleChange(DeliveryOptionEnum.pickup)}
                  label={`Afhalen tussen ${dateToDDMM(krambambouliCantusDate)} en ${dateToDDMMYYYY(pickupEndDate)}`}
                />
                {uniqueDeliveryOptions && (
                  <Radio
                    id={`${field.name}-${DeliveryOptionEnum.delivery}`}
                    name={field.name}
                    required
                    value={DeliveryOptionEnum.delivery}
                    checked={field.state.value === DeliveryOptionEnum.delivery}
                    onChange={() =>
                      field.handleChange(DeliveryOptionEnum.delivery)
                    }
                    label={`Leveren tussen ${dateToDDMM(deliveryStartDate)} en ${dateToDDMM(deliveryEndDate)}`}
                  />
                )}
              </fieldset>
            )}
          </form.Field>
          <form.Subscribe selector={(state) => state.values.deliveryOption}>
            {(deliveryOption) => {
              return (
                (deliveryOption === DeliveryOptionEnum.pickup && (
                  <form.Field name="pickupLocation">
                    {(field) => (
                      <fieldset className={styles.choiceGroup}>
                        <legend>Afhaallocatie</legend>
                        {pickupLocations.map((loc, index) => {
                          return (
                            <Radio
                              key={index}
                              name={field.name}
                              id={`${field.name}-${index}`}
                              value={loc.id}
                              required
                              checked={field.state.value === loc.id}
                              onChange={() => field.handleChange(loc.id)}
                              label={
                                krambambouliCantus.name === loc.name
                                  ? krambambouliCantus.name
                                  : `Bij ${loc.name} vanaf ${pickupStartDate.getDate()}/${pickupStartDate.getMonth() + 1}`
                              }
                            />
                          );
                        })}
                      </fieldset>
                    )}
                  </form.Field>
                )) ||
                (uniqueDeliveryOptions &&
                  deliveryOption === DeliveryOptionEnum.delivery && (
                    <>
                      <fieldset className={styles.choiceGroup}>
                        <legend>Leveroptie</legend>
                        {uniqueDeliveryOptions.map((loc, idx) => {
                          return (
                            <form.Field key={loc.name} name="deliveryZone">
                              {(field) => (
                                <span className={styles.deliveryRow}>
                                  <Radio
                                    id={`${field.name}-${idx}`}
                                    name={field.name}
                                    value={loc.name}
                                    required
                                    checked={loc.name === field.state.value}
                                    onChange={() =>
                                      field.handleChange(loc.name)
                                    }
                                    label={`Levering ${loc.name}`}
                                  />
                                  <p>{formatCurrency(loc.price)}</p>
                                </span>
                              )}
                            </form.Field>
                          );
                        })}
                      </fieldset>
                      <div className={styles.addressRow}>
                        <div className={styles.streetRow}>
                          <form.Field name="streetName">
                            {(field) => (
                              <Field
                                label="Straatnaam"
                                error={firstError(field.state.meta.errors)}
                                className={styles.street}
                              >
                                <Input
                                  id={field.name}
                                  type="text"
                                  value={field.state.value}
                                  name="streetName"
                                  required
                                  onChange={(e) =>
                                    field.handleChange(e.target.value)
                                  }
                                />
                              </Field>
                            )}
                          </form.Field>
                          <form.Field name="houseNumber">
                            {(field) => (
                              <Field
                                label="Nummer"
                                error={firstError(field.state.meta.errors)}
                              >
                                <Input
                                  id={field.name}
                                  type="text"
                                  name={field.name}
                                  required
                                  value={field.state.value}
                                  onChange={(e) =>
                                    field.handleChange(e.target.value)
                                  }
                                />
                              </Field>
                            )}
                          </form.Field>
                          <form.Field name="bus">
                            {(field) => (
                              <Field
                                label="Bus"
                                error={firstError(field.state.meta.errors)}
                              >
                                <Input
                                  id={field.name}
                                  type="text"
                                  name={field.name}
                                  value={field.state.value}
                                  onChange={(e) =>
                                    field.handleChange(e.target.value)
                                  }
                                />
                              </Field>
                            )}
                          </form.Field>
                        </div>
                        <div className={styles.cityRow}>
                          <form.Field name="postalCode">
                            {(field) => (
                              <Field
                                label="Postcode"
                                error={firstError(field.state.meta.errors)}
                              >
                                <Input
                                  id={field.name}
                                  type="number"
                                  name={field.name}
                                  value={field.state.value}
                                  onChange={(e) =>
                                    field.handleChange(e.target.value)
                                  }
                                  required
                                />
                              </Field>
                            )}
                          </form.Field>
                          <form.Field name="city">
                            {(field) => (
                              <Field
                                label="Stad"
                                error={firstError(field.state.meta.errors)}
                              >
                                <Input
                                  id="city"
                                  type="text"
                                  required
                                  value={field.state.value}
                                  name="city"
                                  onChange={(e) =>
                                    field.handleChange(e.target.value)
                                  }
                                />
                              </Field>
                            )}
                          </form.Field>
                        </div>
                      </div>
                    </>
                  ))
              );
            }}
          </form.Subscribe>
          <form.Subscribe
            selector={(state) => ({
              cart: state.values.cart,
              deliveryOption: state.values.deliveryOption,
              deliveryZone: state.values.deliveryZone,
              postcode: state.values.postalCode,
            })}
          >
            {(observable) => {
              let total = observable.cart.reduce((acc, current) => {
                const amount = current.amount;
                if (amount === 0) return acc;
                return acc + amount * current.price;
              }, 0);

              if (observable.deliveryOption === DeliveryOptionEnum.delivery) {
                const deliveryZone =
                  uniqueDeliveryOptions?.find((l) =>
                    l.ranges.find(
                      (r) =>
                        r.from <= parseInt(observable.postcode, 10) &&
                        r.to >= parseInt(observable.postcode, 10),
                    ),
                  ) ||
                  uniqueDeliveryOptions?.find(
                    (l) => l.name === observable.deliveryZone,
                  );

                if (deliveryZone) total += deliveryZone.price;
              }

              return (
                <div className={styles.informationContainer}>
                  <p className={styles.totalRow}>
                    Totaalbedrag <b>{formatCurrency(total)}</b>
                  </p>
                  <p className={styles.emailNotice}>
                    <i>
                      Na het plaatsen van je bestelling ontvang je een e-mail
                      met de betalingsinstructies.
                    </i>
                  </p>
                </div>
              );
            }}
          </form.Subscribe>
          <div className={styles.submitButtonContainer}>
            <form.Subscribe selector={(state) => state.isSubmitting}>
              {(isSubmitting) => (
                <Button type="submit" pending={isSubmitting}>
                  Bestellen
                </Button>
              )}
            </form.Subscribe>
          </div>
        </div>
      </form>
      {message && (
        <Dialog
          title={message.title}
          variant={message.variant}
          onClose={() => setMessage(null)}
        >
          {message.text}
        </Dialog>
      )}
    </div>
  );
}
